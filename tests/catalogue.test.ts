import assert from "node:assert/strict";
import { test } from "node:test";
import {
  catalogStorageKey,
  createInitialCatalog,
  createProduct,
  removeProduct,
  updateProduct,
  validateCatalog,
  type NewProduct,
} from "@/lib/catalog";
import { verifyCredentials, isLoginAllowed, recordLoginAttempt } from "@/lib/auth";
import { getProductUrl, getWhatsAppOrderUrl } from "@/lib/site";

process.env.ADMIN_EMAIL = "owner@example.test";
process.env.ADMIN_PASSWORD = "a-long-test-password";
process.env.SESSION_SECRET = "test-session-secret-with-at-least-32-characters";

function productValues(overrides: Partial<NewProduct> = {}): NewProduct {
  return {
    productCode: "TEST-001",
    name: "Test Saree",
    price: 1299,
    originalPrice: null,
    description: "A test description.",
    image: "/images/red-banarasi.svg",
    images: ["/images/red-banarasi.svg"],
    category: "Test",
    fabric: "Silk",
    sareeType: "Banarasi",
    color: "Red",
    occasion: "Wedding",
    specifications: [],
    stockStatus: "in_stock",
    published: true,
    featured: false,
    ...overrides,
  };
}

function installBrowserStorage() {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
      dispatchEvent: () => true,
    },
  });
  return values;
}

test("seed catalogue has unique product IDs and permanent slugs", () => {
  const catalog = validateCatalog(createInitialCatalog());
  assert.equal(catalog.products.length, 5);
  assert.equal(new Set(catalog.products.map((product) => product.productCode)).size, 5);
  assert.equal(new Set(catalog.products.map((product) => product.slug)).size, 5);
});

test("catalogue validation rejects duplicate IDs and invalid prices", () => {
  const catalog = createInitialCatalog();
  const duplicate = { ...catalog, products: [...catalog.products, catalog.products[0]] };
  assert.throws(() => validateCatalog(duplicate), /duplicate IDs/);
  const invalid = {
    ...catalog,
    products: catalog.products.map((product, index) => index ? product : { ...product, price: -1 }),
  };
  assert.throws(() => validateCatalog(invalid), /invalid product details/);

  const externalImage = {
    ...catalog,
    products: catalog.products.map((product, index) =>
      index === 0
        ? { ...product, image: "https://images.example/saree.jpg", images: ["https://images.example/saree.jpg"] }
        : product,
    ),
  };
  assert.throws(() => validateCatalog(externalImage), /invalid product details/);
  assert.throws(
    () => validateCatalog({ ...catalog, settings: { ...catalog.settings, whatsappNumber: "invalid" } }),
    /not a valid Saree House catalogue/,
  );
});

test("browser catalogue supports create, stable-slug updates, deletion, and non-reused slugs", () => {
  const storage = installBrowserStorage();
  const created = createProduct(createInitialCatalog(), productValues());
  assert.equal(created.slug, "test-saree");
  assert.ok(storage.has(catalogStorageKey));

  const current = validateCatalog(JSON.parse(storage.get(catalogStorageKey) ?? "null") as unknown);
  const updated = updateProduct(current, created.id, productValues({
    name: "Renamed Test Saree",
    price: 1499,
  }));
  assert.equal(updated.slug, created.slug);
  assert.equal(updated.price, 1499);

  const afterUpdate = validateCatalog(JSON.parse(storage.get(catalogStorageKey) ?? "null") as unknown);
  removeProduct(afterUpdate, created.id);
  const afterDelete = validateCatalog(JSON.parse(storage.get(catalogStorageKey) ?? "null") as unknown);
  const replacement = createProduct(afterDelete, productValues({ productCode: "TEST-002" }));
  assert.equal(replacement.slug, "test-saree-2");
});

test("product IDs cannot be duplicated", () => {
  installBrowserStorage();
  const catalog = createInitialCatalog();
  assert.throws(
    () => createProduct(catalog, productValues({ productCode: catalog.products[0].productCode })),
    /already in use/,
  );
});

test("admin credentials and login throttling are enforced", () => {
  assert.equal(verifyCredentials("owner@example.test", "a-long-test-password"), true);
  assert.equal(verifyCredentials("owner@example.test", "wrong-password"), false);
  const identifier = "test-rate-limit-entry";
  for (let attempt = 0; attempt < 10; attempt += 1) recordLoginAttempt(identifier, false);
  assert.equal(isLoginAllowed(identifier), false);
  recordLoginAttempt(identifier, true);
  assert.equal(isLoginAllowed(identifier), true);
});

test("WhatsApp enquiry includes product ID, price, and direct product URL", () => {
  const product = {
    name: "Test Saree",
    productCode: "TEST-001",
    price: 1299,
    slug: "test-saree",
  };
  const url = getProductUrl(product.slug, "https://saree.example");
  assert.equal(url, "https://saree.example/products/test-saree");
  const whatsapp = new URL(getWhatsAppOrderUrl(product, url, "919876543210"));
  assert.equal(whatsapp.pathname, "/919876543210");
  const message = whatsapp.searchParams.get("text") ?? "";
  assert.match(message, /TEST-001/);
  assert.match(message, /₹1,299/);
  assert.match(message, /https:\/\/saree\.example\/products\/test-saree/);
});
