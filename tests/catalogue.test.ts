import assert from "node:assert/strict";
import { test } from "node:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL = "";
process.env.DATABASE_PATH = ":memory:";
process.env.ADMIN_EMAIL = "owner@example.test";
process.env.ADMIN_PASSWORD = "a-long-test-password";
process.env.SESSION_SECRET = "test-session-secret-with-at-least-32-characters";
process.env.SITE_URL = "https://saree.example";
process.env.WHATSAPP_NUMBER = "919876543210";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-api-key";
process.env.CLOUDINARY_API_SECRET = "test-cloudinary-secret";

const dependencies = Promise.all([
  import("@/lib/db"),
  import("@/lib/product-form"),
  import("@/lib/auth"),
  import("@/lib/site"),
  import("@/lib/cloudinary"),
]);

function productForm(overrides: Record<string, string> = {}): FormData {
  const form = new FormData();
  form.set("name", "Test Saree");
  form.set("price", "1299");
  form.set("description", "A test description.");
  form.set("category", "Test");
  form.set("stockStatus", "in_stock");
  form.set("published", "true");
  for (const [key, value] of Object.entries(overrides)) form.set(key, value);
  return form;
}

test("product form validation rejects malformed values and raw image uploads", async () => {
  const [, { parseProductForm }] = await dependencies;
  assert.equal("values" in parseProductForm(productForm()), true);
  assert.equal("error" in parseProductForm(productForm({ price: "1e9" })), true);

  const formWithRawImage = productForm();
  formWithRawImage.set("image", new File(["not uploaded"], "image.png", { type: "image/png" }));
  const result = parseProductForm(formWithRawImage);
  assert.equal("error" in result, true);
});

test("admin credentials compare correctly and do not accept invalid passwords", async () => {
  const [, , { verifyCredentials }] = await dependencies;
  assert.equal(verifyCredentials("owner@example.test", "a-long-test-password"), true);
  assert.equal(verifyCredentials("owner@example.test", "wrong-password"), false);
  assert.equal(verifyCredentials("other@example.test", "a-long-test-password"), false);
});

test("admin sign-in throttles repeated failures", async () => {
  const [database] = await dependencies;
  const identifier = "test-rate-limit-entry";
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await database.recordLoginAttempt(identifier, false);
  }
  assert.equal(await database.isLoginAllowed(identifier), false);
  await database.recordLoginAttempt(identifier, true);
  assert.equal(await database.isLoginAllowed(identifier), true);
});

test("product URLs and WhatsApp orders include the exact product details", async () => {
  const [, , , { getProductUrl, getWhatsAppOrderUrl }] = await dependencies;
  const product = { name: "Test Saree", price: 1299, slug: "test-saree" };
  assert.equal(getProductUrl(product.slug), "https://saree.example/products/test-saree");

  const whatsapp = new URL(getWhatsAppOrderUrl(product));
  assert.equal(whatsapp.pathname, "/919876543210");
  assert.match(whatsapp.searchParams.get("text") ?? "", /Test Saree/);
  assert.match(whatsapp.searchParams.get("text") ?? "", /₹1,299/);
  assert.match(whatsapp.searchParams.get("text") ?? "", /https:\/\/saree\.example\/products\/test-saree/);
});

test("Cloudinary upload signing returns only public upload credentials", async () => {
  const [, , , , { createProductImageUploadSignature }] = await dependencies;
  const signature = createProductImageUploadSignature();
  assert.equal(signature.cloudName, "test-cloud");
  assert.equal(signature.apiKey, "test-api-key");
  assert.equal(signature.assetFolder, "saree-house/products");
  assert.ok(signature.signature.length > 20);
  assert.equal("apiSecret" in signature, false);
});

test("local catalogue supports filtering, CRUD, publication, and permanent slugs", async () => {
  const [database] = await dependencies;
  const initialProducts = await database.getProducts();
  assert.equal(initialProducts.length, 5);

  const weddingCollection = await database.getPublishedProductsPage(1, 12, "Wedding");
  assert.equal(weddingCollection.totalCount, 1);
  assert.equal(weddingCollection.products[0]?.category, "Wedding");

  const created = await database.createProduct({
    name: "Test Saree",
    price: 1299,
    description: "A test description.",
    image: "/images/red-banarasi.svg",
    imagePublicId: null,
    category: "Test",
    stockStatus: "in_stock",
    published: false,
  });
  assert.equal(created.slug, "test-saree");
  assert.equal(await database.getPublishedProductBySlug(created.slug), undefined);

  const updated = await database.updateProduct(created.id, {
    name: "Renamed Test Saree",
    price: 1499,
    description: "Updated details.",
    image: "/images/red-banarasi.svg",
    imagePublicId: null,
    category: "Test",
    stockStatus: "out_of_stock",
    published: true,
  });
  assert.equal(updated?.slug, created.slug);
  assert.equal((await database.getPublishedProductBySlug(created.slug))?.price, 1499);

  const deleted = await database.deleteProduct(created.id);
  assert.equal(deleted?.id, created.id);
  assert.equal(await database.getPublishedProductBySlug(created.slug), undefined);

  const replacement = await database.createProduct({
    name: "Test Saree",
    price: 1299,
    description: "A second test product.",
    image: "/images/red-banarasi.svg",
    imagePublicId: null,
    category: "Test",
    stockStatus: "in_stock",
    published: true,
  });
  assert.equal(replacement.slug, "test-saree-2");
});
