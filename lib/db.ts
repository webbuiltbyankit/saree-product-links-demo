import "server-only";
import { randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import type { Product, StockStatus } from "@/lib/products";
import { initialProducts } from "@/lib/products";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  price: string | number;
  description: string;
  image: string;
  image_public_id?: string | null;
  category: string;
  stock_status: StockStatus;
  published: boolean;
  created_at: Date | string;
  updated_at: Date | string;
};

type ProductValues = Pick<
  Product,
  | "name"
  | "price"
  | "description"
  | "image"
  | "imagePublicId"
  | "category"
  | "stockStatus"
  | "published"
>;

type DatabaseGlobal = typeof globalThis & {
  sareeHousePool?: Pool;
  sareeHouseSchemaReady?: Promise<void>;
};

const databaseGlobal = globalThis as DatabaseGlobal;
const useLocalDatabase = process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL;
const loginWindowMilliseconds = 15 * 60 * 1000;
const loginAttemptLimit = 10;
const localLoginAttempts = new Map<
  string,
  { failures: number; windowStartedAt: number; lockedUntil: number }
>();

function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be configured to use the hosted PostgreSQL database.");
  }
  if (!databaseGlobal.sareeHousePool) {
    databaseGlobal.sareeHousePool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 1,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 10_000,
    });
  }
  return databaseGlobal.sareeHousePool;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: Number(row.price),
    description: row.description,
    image: row.image,
    imagePublicId: row.image_public_id ?? null,
    category: row.category,
    stockStatus: row.stock_status,
    published: row.published,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

function createSlugBase(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "saree-product";
}

async function initializeDatabase(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      image_public_id TEXT,
      category TEXT NOT NULL,
      stock_status TEXT NOT NULL CHECK (stock_status IN ('in_stock', 'out_of_stock')),
      published BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    )
  `);
  await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS image_public_id TEXT");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reserved_product_slugs (
      slug TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      reserved_at TIMESTAMPTZ NOT NULL
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_login_attempts (
      identifier_hash TEXT PRIMARY KEY,
      failures INTEGER NOT NULL,
      window_started_at TIMESTAMPTZ NOT NULL,
      locked_until TIMESTAMPTZ
    )
  `);
  await pool.query(
    "DELETE FROM admin_login_attempts WHERE window_started_at < NOW() - INTERVAL '1 day'",
  );
  await pool.query(`
    INSERT INTO reserved_product_slugs (slug, product_id, reserved_at)
    SELECT slug, id, created_at FROM products
    ON CONFLICT (slug) DO NOTHING
  `);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM products",
    );
    if (Number(result.rows[0]?.count ?? 0) === 0) {
      for (const product of initialProducts) {
        const now = new Date();
        await client.query(
          `INSERT INTO products
            (id, name, slug, price, description, image, image_public_id, category, stock_status, published, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, NULL, $7, $8, $9, $10, $10)
           ON CONFLICT (id) DO NOTHING`,
          [
            product.id,
            product.name,
            product.slug,
            product.price,
            product.description,
            product.image,
            product.category,
            product.stockStatus,
            product.published,
            now,
          ],
        );
        await client.query(
          `INSERT INTO reserved_product_slugs (slug, product_id, reserved_at)
           VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING`,
          [product.slug, product.id, now],
        );
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function ensureDatabase(): Promise<void> {
  if (useLocalDatabase) return;
  const pool = getPool();
  if (!databaseGlobal.sareeHouseSchemaReady) {
    databaseGlobal.sareeHouseSchemaReady = initializeDatabase(pool).catch((error: unknown) => {
      databaseGlobal.sareeHouseSchemaReady = undefined;
      throw error;
    });
  }
  await databaseGlobal.sareeHouseSchemaReady;
}

export async function isLoginAllowed(identifierHash: string): Promise<boolean> {
  if (useLocalDatabase) {
    const attempt = localLoginAttempts.get(identifierHash);
    if (!attempt) return true;
    if (Date.now() - attempt.windowStartedAt >= loginWindowMilliseconds) {
      localLoginAttempts.delete(identifierHash);
      return true;
    }
    return attempt.lockedUntil <= Date.now();
  }
  await ensureDatabase();
  const result = await getPool().query<{ blocked: boolean }>(
    `SELECT COALESCE(locked_until > NOW(), FALSE) AS blocked
     FROM admin_login_attempts WHERE identifier_hash = $1`,
    [identifierHash],
  );
  return !result.rows[0]?.blocked;
}

export async function recordLoginAttempt(
  identifierHash: string,
  successful: boolean,
): Promise<void> {
  if (useLocalDatabase) {
    if (successful) {
      localLoginAttempts.delete(identifierHash);
      return;
    }
    const now = Date.now();
    const current = localLoginAttempts.get(identifierHash);
    const expired = !current || now - current.windowStartedAt >= loginWindowMilliseconds;
    const failures = expired ? 1 : current.failures + 1;
    localLoginAttempts.set(identifierHash, {
      failures,
      windowStartedAt: expired ? now : current.windowStartedAt,
      lockedUntil: failures >= loginAttemptLimit ? now + loginWindowMilliseconds : 0,
    });
    return;
  }

  await ensureDatabase();
  if (successful) {
    await getPool().query(
      "DELETE FROM admin_login_attempts WHERE identifier_hash = $1",
      [identifierHash],
    );
    return;
  }
  await getPool().query(
    `INSERT INTO admin_login_attempts
      (identifier_hash, failures, window_started_at, locked_until)
     VALUES ($1, 1, NOW(), NULL)
     ON CONFLICT (identifier_hash) DO UPDATE SET
       failures = CASE
         WHEN admin_login_attempts.window_started_at <= NOW() - INTERVAL '15 minutes' THEN 1
         ELSE admin_login_attempts.failures + 1
       END,
       window_started_at = CASE
         WHEN admin_login_attempts.window_started_at <= NOW() - INTERVAL '15 minutes' THEN NOW()
         ELSE admin_login_attempts.window_started_at
       END,
       locked_until = CASE
         WHEN admin_login_attempts.window_started_at <= NOW() - INTERVAL '15 minutes' THEN NULL
         WHEN admin_login_attempts.failures + 1 >= $2 THEN NOW() + INTERVAL '15 minutes'
         ELSE admin_login_attempts.locked_until
       END`,
    [identifierHash, loginAttemptLimit],
  );
}

async function localDatabase() {
  if (!useLocalDatabase) {
    throw new Error("The local SQLite adapter is available only outside production.");
  }
  return import("@/lib/db-sqlite");
}

export async function getProducts(): Promise<Product[]> {
  if (useLocalDatabase) return (await localDatabase()).getProducts();
  await ensureDatabase();
  const result = await getPool().query<ProductRow>(
    "SELECT * FROM products ORDER BY created_at DESC, id ASC",
  );
  return result.rows.map(mapProduct);
}

export async function getPublishedProducts(): Promise<Product[]> {
  if (useLocalDatabase) return (await localDatabase()).getPublishedProducts();
  await ensureDatabase();
  const result = await getPool().query<ProductRow>(
    "SELECT * FROM products WHERE published = TRUE ORDER BY created_at DESC, id ASC",
  );
  return result.rows.map(mapProduct);
}

export async function getPublishedProductsPage(
  requestedPage: number,
  pageSize: number,
  category?: string,
): Promise<{ products: Product[]; page: number; totalPages: number; totalCount: number }> {
  if (useLocalDatabase) {
    return (await localDatabase()).getPublishedProductsPage(requestedPage, pageSize, category);
  }
  await ensureDatabase();
  const pool = getPool();
  const categoryFilter = category ? " AND category = $1" : "";
  const values = category ? [category] : [];
  const count = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM products WHERE published = TRUE${categoryFilter}`,
    values,
  );
  const totalCount = Number(count.rows[0]?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.max(1, Math.min(Math.floor(requestedPage), totalPages));
  const limitPosition = values.length + 1;
  const offsetPosition = values.length + 2;
  const result = await pool.query<ProductRow>(
    `SELECT * FROM products
     WHERE published = TRUE${categoryFilter}
     ORDER BY created_at DESC, id ASC
     LIMIT $${limitPosition} OFFSET $${offsetPosition}`,
    [...values, pageSize, (page - 1) * pageSize],
  );
  return { products: result.rows.map(mapProduct), page, totalPages, totalCount };
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | undefined> {
  if (useLocalDatabase) return (await localDatabase()).getPublishedProductBySlug(slug);
  await ensureDatabase();
  const result = await getPool().query<ProductRow>(
    "SELECT * FROM products WHERE slug = $1 AND published = TRUE",
    [slug],
  );
  return result.rows[0] ? mapProduct(result.rows[0]) : undefined;
}

export async function getProductById(id: string): Promise<Product | undefined> {
  if (useLocalDatabase) return (await localDatabase()).getProductById(id);
  await ensureDatabase();
  const result = await getPool().query<ProductRow>("SELECT * FROM products WHERE id = $1", [id]);
  return result.rows[0] ? mapProduct(result.rows[0]) : undefined;
}

export async function getRecentProducts(limit = 5): Promise<Product[]> {
  if (useLocalDatabase) return (await localDatabase()).getRecentProducts(limit);
  await ensureDatabase();
  const result = await getPool().query<ProductRow>(
    "SELECT * FROM products ORDER BY created_at DESC, id ASC LIMIT $1",
    [limit],
  );
  return result.rows.map(mapProduct);
}

export async function updateProduct(
  id: string,
  values: ProductValues,
): Promise<Product | undefined> {
  if (useLocalDatabase) return (await localDatabase()).updateProduct(id, values);
  await ensureDatabase();
  const result = await getPool().query<ProductRow>(
    `UPDATE products
     SET name = $1, price = $2, description = $3, image = $4, image_public_id = $5,
         category = $6, stock_status = $7, published = $8, updated_at = NOW()
     WHERE id = $9
     RETURNING *`,
    [
      values.name,
      values.price,
      values.description,
      values.image,
      values.imagePublicId ?? null,
      values.category,
      values.stockStatus,
      values.published,
      id,
    ],
  );
  return result.rows[0] ? mapProduct(result.rows[0]) : undefined;
}

export async function createProduct(values: ProductValues): Promise<Product> {
  if (useLocalDatabase) return (await localDatabase()).createProduct(values);
  await ensureDatabase();
  const pool = getPool();
  const client: PoolClient = await pool.connect();
  const id = randomUUID();
  const timestamp = new Date();
  const baseSlug = createSlugBase(values.name);

  try {
    await client.query("BEGIN");
    let slug = baseSlug;
    for (let suffix = 2; ; suffix += 1) {
      if (suffix > 2) slug = `${baseSlug}-${suffix}`;
      const reserved = await client.query(
        `INSERT INTO reserved_product_slugs (slug, product_id, reserved_at)
         VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING RETURNING slug`,
        [slug, id, timestamp],
      );
      if (reserved.rowCount === 1) break;
    }

    const result = await client.query<ProductRow>(
      `INSERT INTO products
        (id, name, slug, price, description, image, image_public_id, category, stock_status, published, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)
       RETURNING *`,
      [
        id,
        values.name,
        slug,
        values.price,
        values.description,
        values.image,
        values.imagePublicId ?? null,
        values.category,
        values.stockStatus,
        values.published,
        timestamp,
      ],
    );
    await client.query("COMMIT");
    return mapProduct(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteProduct(id: string): Promise<Product | undefined> {
  if (useLocalDatabase) return (await localDatabase()).deleteProduct(id);
  await ensureDatabase();
  const result = await getPool().query<ProductRow>(
    "DELETE FROM products WHERE id = $1 RETURNING *",
    [id],
  );
  return result.rows[0] ? mapProduct(result.rows[0]) : undefined;
}

export async function getProductStats(): Promise<{
  total: number;
  published: number;
  unpublished: number;
  outOfStock: number;
}> {
  if (useLocalDatabase) return (await localDatabase()).getProductStats();
  await ensureDatabase();
  const result = await getPool().query<{
    total: string;
    published: string;
    unpublished: string;
    out_of_stock: string;
  }>(`
    SELECT
      COUNT(*)::text AS total,
      COUNT(*) FILTER (WHERE published = TRUE)::text AS published,
      COUNT(*) FILTER (WHERE published = FALSE)::text AS unpublished,
      COUNT(*) FILTER (WHERE stock_status = 'out_of_stock')::text AS out_of_stock
    FROM products
  `);
  const stats = result.rows[0];
  return {
    total: Number(stats?.total ?? 0),
    published: Number(stats?.published ?? 0),
    unpublished: Number(stats?.unpublished ?? 0),
    outOfStock: Number(stats?.out_of_stock ?? 0),
  };
}

export async function importProducts(
  products: Product[],
  reservedSlugs: Array<{ slug: string; productId: string; reservedAt: string }> = [],
): Promise<void> {
  await ensureDatabase();
  if (useLocalDatabase) {
    throw new Error("Product import is only available for the hosted PostgreSQL database.");
  }
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    for (const product of products) {
      await client.query(
        `INSERT INTO products
          (id, name, slug, price, description, image, image_public_id, category, stock_status, published, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, slug = EXCLUDED.slug, price = EXCLUDED.price,
           description = EXCLUDED.description,
           image = EXCLUDED.image, image_public_id = EXCLUDED.image_public_id,
           category = EXCLUDED.category,
           stock_status = EXCLUDED.stock_status, published = EXCLUDED.published,
           created_at = EXCLUDED.created_at, updated_at = EXCLUDED.updated_at`,
        [
          product.id,
          product.name,
          product.slug,
          product.price,
          product.description,
          product.image,
          product.imagePublicId ?? null,
          product.category,
          product.stockStatus,
          product.published,
          product.createdAt,
          product.updatedAt,
        ],
      );
      await client.query(
        `INSERT INTO reserved_product_slugs (slug, product_id, reserved_at)
         VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING`,
        [product.slug, product.id, product.createdAt],
      );
    }
    for (const reserved of reservedSlugs) {
      await client.query(
        `INSERT INTO reserved_product_slugs (slug, product_id, reserved_at)
         VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING`,
        [reserved.slug, reserved.productId, reserved.reservedAt],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
