import fs from "node:fs/promises";
import path from "node:path";
import Database from "better-sqlite3";
import { loadEnvConfig } from "@next/env";
import type { Product, StockStatus } from "@/lib/products";

type SqliteProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  image: string;
  image_public_id?: string | null;
  category: string;
  stock_status: StockStatus;
  published?: number | boolean;
  created_at: string;
  updated_at: string;
};

type SqliteReservedSlug = {
  slug: string;
  product_id: string;
  reserved_at: string;
};

async function migrate(): Promise<void> {
  loadEnvConfig(process.cwd());
  const [{ ensureDatabase, importProducts }, { uploadProductImage }] = await Promise.all([
    import("@/lib/db"),
    import("@/lib/cloudinary"),
  ]);
  const sourcePath = path.resolve(process.argv[2] ?? "data/products.sqlite");
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  let products: Product[];
  let reservedSlugs: Array<{ slug: string; productId: string; reservedAt: string }> = [];

  try {
    const rows = source
      .prepare("SELECT * FROM products ORDER BY created_at ASC, id ASC")
      .all() as SqliteProductRow[];
    const hasReservedSlugTable = source
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'reserved_product_slugs'")
      .get();
    if (hasReservedSlugTable) {
      reservedSlugs = (source
        .prepare("SELECT slug, product_id, reserved_at FROM reserved_product_slugs")
        .all() as SqliteReservedSlug[]).map((row) => ({
        slug: row.slug,
        productId: row.product_id,
        reservedAt: new Date(row.reserved_at).toISOString(),
      }));
    }
    products = [];

    for (const row of rows) {
      let image = row.image;
      let imagePublicId = row.image_public_id ?? null;
      if (image.startsWith("/uploads/")) {
        const filename = path.basename(image);
        const extension = path.extname(filename).toLowerCase();
        const contentType =
          extension === ".jpg" || extension === ".jpeg"
            ? "image/jpeg"
            : extension === ".png"
              ? "image/png"
              : extension === ".webp"
                ? "image/webp"
                : undefined;
        if (!contentType || filename !== image.slice("/uploads/".length)) {
          throw new Error(`Unsupported local upload path for product ${row.id}.`);
        }
        const localImagePath = path.join(process.cwd(), "public", "uploads", filename);
        const file = new File([await fs.readFile(localImagePath)], filename, {
          type: contentType,
        });
        const uploaded = await uploadProductImage(file);
        image = uploaded.secure_url;
        imagePublicId = uploaded.public_id;
      }

      products.push({
        id: row.id,
        name: row.name,
        slug: row.slug,
        price: Number(row.price),
        description: row.description,
        image,
        imagePublicId,
        category: row.category,
        stockStatus: row.stock_status,
        published: row.published === undefined ? true : Boolean(row.published),
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
      });
    }
  } finally {
    source.close();
  }

  await ensureDatabase();
  await importProducts(products, reservedSlugs);
  console.log(`Imported ${products.length} products. The local SQLite database was not changed.`);
}

migrate().catch((error: unknown) => {
  console.error("SQLite-to-Neon migration failed; the source database was left untouched.", error);
  process.exitCode = 1;
});
