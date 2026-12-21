import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { initialProducts, type Product, type StockStatus } from "@/lib/products";

const databasePath =
  process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "products.sqlite");

if (databasePath !== ":memory:") {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

const database = new Database(databasePath);
database.pragma("busy_timeout = 10000");
database.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    price REAL NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    image_public_id TEXT,
    category TEXT NOT NULL,
    stock_status TEXT NOT NULL CHECK (stock_status IN ('in_stock', 'out_of_stock')),
    published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

const productColumns = database.prepare("PRAGMA table_info(products)").all() as {
  name: string;
}[];
if (!productColumns.some((column) => column.name === "published")) {
  database.exec(
    "ALTER TABLE products ADD COLUMN published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1))",
  );
}
if (!productColumns.some((column) => column.name === "image_public_id")) {
  database.exec("ALTER TABLE products ADD COLUMN image_public_id TEXT");
}

database.exec(`
  CREATE TABLE IF NOT EXISTS reserved_product_slugs (
    slug TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    reserved_at TEXT NOT NULL
  )
`);
database
  .prepare(`
    INSERT OR IGNORE INTO reserved_product_slugs (slug, product_id, reserved_at)
    SELECT slug, id, created_at FROM products
  `)
  .run();

const seed = database.transaction(() => {
  const count = database.prepare("SELECT COUNT(*) AS count FROM products").get() as {
    count: number;
  };
  if (count.count !== 0) return;
  const timestamp = new Date().toISOString();
  const insert = database.prepare(`
    INSERT INTO products
    (id, name, slug, price, description, image, image_public_id, category, stock_status, published, created_at, updated_at)
    VALUES
    (@id, @name, @slug, @price, @description, @image, @imagePublicId, @category, @stockStatus, @published, @createdAt, @updatedAt)
  `);
  for (const product of initialProducts) {
    insert.run({
      ...product,
      imagePublicId: product.imagePublicId ?? null,
      published: Number(product.published),
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    database
      .prepare(
        "INSERT OR IGNORE INTO reserved_product_slugs (slug, product_id, reserved_at) VALUES (?, ?, ?)",
      )
      .run(product.slug, product.id, timestamp);
  }
});
seed.immediate();

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  image: string;
  image_public_id?: string | null;
  category: string;
  stock_status: StockStatus;
  published: number;
  created_at: string;
  updated_at: string;
};

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price,
    description: row.description,
    image: row.image,
    imagePublicId: row.image_public_id ?? null,
    category: row.category,
    stockStatus: row.stock_status,
    published: row.published === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getProducts(): Product[] {
  const rows = database
    .prepare("SELECT * FROM products ORDER BY created_at DESC, rowid ASC")
    .all() as ProductRow[];
  return rows.map(mapProduct);
}

export function getPublishedProducts(): Product[] {
  const rows = database
    .prepare("SELECT * FROM products WHERE published = 1 ORDER BY created_at DESC, rowid ASC")
    .all() as ProductRow[];
  return rows.map(mapProduct);
}

export function getPublishedProductsPage(
  requestedPage: number,
  pageSize: number,
  category?: string,
): { products: Product[]; page: number; totalPages: number; totalCount: number } {
  const categoryFilter = category ? " AND category = ?" : "";
  const values = category ? [category] : [];
  const count = database
    .prepare(`SELECT COUNT(*) AS count FROM products WHERE published = 1${categoryFilter}`)
    .get(...values) as { count: number };
  const totalPages = Math.max(1, Math.ceil(count.count / pageSize));
  const page = Math.max(1, Math.min(Math.floor(requestedPage), totalPages));
  const rows = database
    .prepare(`
      SELECT * FROM products
      WHERE published = 1${categoryFilter}
      ORDER BY created_at DESC, rowid ASC
      LIMIT ? OFFSET ?
    `)
    .all(...values, pageSize, (page - 1) * pageSize) as ProductRow[];

  return { products: rows.map(mapProduct), page, totalPages, totalCount: count.count };
}

export function getRecentProducts(limit = 5): Product[] {
  const rows = database
    .prepare("SELECT * FROM products ORDER BY created_at DESC, rowid ASC LIMIT ?")
    .all(limit) as ProductRow[];
  return rows.map(mapProduct);
}

export function getPublishedProductBySlug(slug: string): Product | undefined {
  const row = database
    .prepare("SELECT * FROM products WHERE slug = ? AND published = 1")
    .get(slug) as ProductRow | undefined;
  return row ? mapProduct(row) : undefined;
}

export function getProductById(id: string): Product | undefined {
  const row = database.prepare("SELECT * FROM products WHERE id = ?").get(id) as
    | ProductRow
    | undefined;
  return row ? mapProduct(row) : undefined;
}

export function updateProduct(
  id: string,
  values: Pick<
    Product,
    | "name"
    | "price"
    | "description"
    | "image"
    | "imagePublicId"
    | "category"
    | "stockStatus"
    | "published"
  >,
): Product | undefined {
  const result = database
    .prepare(`
      UPDATE products
      SET name = @name,
          price = @price,
          description = @description,
          image = @image,
          image_public_id = @imagePublicId,
          category = @category,
          stock_status = @stockStatus,
          published = @published,
          updated_at = @updatedAt
      WHERE id = @id
    `)
    .run({
      ...values,
      imagePublicId: values.imagePublicId ?? null,
      published: Number(values.published),
      id,
      updatedAt: new Date().toISOString(),
    });

  if (result.changes === 0) return undefined;
  const row = database.prepare("SELECT * FROM products WHERE id = ?").get(id) as ProductRow;
  return mapProduct(row);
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

export function createProduct(
  values: Pick<
    Product,
    | "name"
    | "price"
    | "description"
    | "image"
    | "imagePublicId"
    | "category"
    | "stockStatus"
    | "published"
  >,
): Product {
  const timestamp = new Date().toISOString();
  const id = randomUUID();
  const create = database.transaction(() => {
    const baseSlug = createSlugBase(values.name);
    let slug = baseSlug;
    let suffix = 2;
    const isReserved = database.prepare("SELECT 1 FROM reserved_product_slugs WHERE slug = ?");
    while (isReserved.get(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    database
      .prepare(`
        INSERT INTO products
          (id, name, slug, price, description, image, image_public_id, category, stock_status, published, created_at, updated_at)
        VALUES
          (@id, @name, @slug, @price, @description, @image, @imagePublicId, @category, @stockStatus, @published, @createdAt, @updatedAt)
      `)
      .run({
        ...values,
        id,
        slug,
        imagePublicId: values.imagePublicId ?? null,
        published: Number(values.published),
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    database
      .prepare(
        "INSERT INTO reserved_product_slugs (slug, product_id, reserved_at) VALUES (?, ?, ?)",
      )
      .run(slug, id, timestamp);

    return mapProduct(
      database.prepare("SELECT * FROM products WHERE id = ?").get(id) as ProductRow,
    );
  });
  return create.immediate();
}

export function deleteProduct(id: string): Product | undefined {
  const remove = database.transaction(() => {
    const product = getProductById(id);
    if (!product) return undefined;
    database.prepare("DELETE FROM products WHERE id = ?").run(id);
    return product;
  });
  return remove.immediate();
}

export function getProductStats(): {
  total: number;
  published: number;
  unpublished: number;
  outOfStock: number;
} {
  const stats = database
    .prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(published), 0) AS published,
        COALESCE(SUM(CASE WHEN published = 0 THEN 1 ELSE 0 END), 0) AS unpublished,
        COALESCE(SUM(CASE WHEN stock_status = 'out_of_stock' THEN 1 ELSE 0 END), 0) AS outOfStock
      FROM products
    `)
    .get() as { total: number; published: number; unpublished: number; outOfStock: number };
  return stats;
}
