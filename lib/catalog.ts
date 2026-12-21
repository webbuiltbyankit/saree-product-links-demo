import { initialProducts, type Product } from "@/lib/products";

export const catalogStorageKey = "saree-house.catalog.v1";
export const catalogEventName = "saree-house:catalog-updated";

export type StoreSettings = {
  whatsappNumber: string;
  instagramUrl: string;
};

export type CatalogState = {
  version: 1;
  products: Product[];
  reservedSlugs: string[];
  categories: string[];
  settings: StoreSettings;
};

export type NewProduct = Omit<Product, "id" | "slug" | "createdAt" | "updatedAt">;

export const defaultSettings: StoreSettings = {
  whatsappNumber: "",
  instagramUrl: "",
};

export function createInitialCatalog(): CatalogState {
  return {
    version: 1,
    products: initialProducts.map((product) => {
      const timestamp = new Date(0).toISOString();
      return { ...product, createdAt: timestamp, updatedAt: timestamp };
    }),
    reservedSlugs: initialProducts.map((product) => product.slug),
    categories: [...new Set(initialProducts.map((product) => product.category))].sort(),
    settings: { ...defaultSettings },
  };
}

export function createSlugBase(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "saree-product";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInstagramUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "instagram.com" || url.hostname === "www.instagram.com")
    );
  } catch {
    return false;
  }
}

function isProductImage(value: string): boolean {
  return (
    (/^\/(?:images|uploads)\/[A-Za-z0-9._/-]+$/.test(value) && !value.includes("..")) ||
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)
  );
}

function isProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.productCode === "string" &&
    typeof value.name === "string" &&
    typeof value.slug === "string" &&
    typeof value.price === "number" &&
    (value.originalPrice === null || typeof value.originalPrice === "number") &&
    typeof value.description === "string" &&
    typeof value.image === "string" &&
    Array.isArray(value.images) &&
    value.images.length > 0 &&
    value.images.every((image) => typeof image === "string") &&
    typeof value.category === "string" &&
    typeof value.fabric === "string" &&
    typeof value.sareeType === "string" &&
    typeof value.color === "string" &&
    typeof value.occasion === "string" &&
    Array.isArray(value.specifications) &&
    value.specifications.every(
      (specification) =>
        isRecord(specification) &&
        typeof specification.label === "string" &&
        typeof specification.value === "string",
    ) &&
    (value.stockStatus === "in_stock" || value.stockStatus === "out_of_stock") &&
    typeof value.published === "boolean" &&
    typeof value.featured === "boolean" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

export function validateCatalog(value: unknown): CatalogState {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.products) ||
    !value.products.every(isProduct) ||
    !Array.isArray(value.reservedSlugs) ||
    !value.reservedSlugs.every((slug) => typeof slug === "string") ||
    !Array.isArray(value.categories) ||
    !value.categories.every((category) => typeof category === "string") ||
    !isRecord(value.settings) ||
    typeof value.settings.whatsappNumber !== "string" ||
    typeof value.settings.instagramUrl !== "string" ||
    (value.settings.whatsappNumber !== "" &&
      !/^[1-9]\d{7,14}$/.test(value.settings.whatsappNumber)) ||
    (value.settings.instagramUrl !== "" &&
      !isInstagramUrl(value.settings.instagramUrl))
  ) {
    throw new Error("This backup file is not a valid Saree House catalogue.");
  }

  const products = value.products;
  const ids = products.map((product) => product.id);
  const codes = products.map((product) => product.productCode.trim().toLowerCase());
  const slugs = products.map((product) => product.slug);
  if (
    new Set(ids).size !== ids.length ||
    new Set(codes).size !== codes.length ||
    new Set(slugs).size !== slugs.length ||
    products.some(
      (product) =>
        !product.id.trim() ||
        !product.productCode.trim() ||
        product.productCode.length > 40 ||
        !product.name.trim() ||
        !product.slug.trim() ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) ||
        !Number.isFinite(product.price) ||
        product.price <= 0 ||
        (product.originalPrice !== null &&
          (!Number.isFinite(product.originalPrice) || product.originalPrice < product.price)) ||
        product.images.length > 8 ||
        product.image !== product.images[0] ||
        product.name.length > 120 ||
        product.description.length > 2000 ||
        product.category.length > 80 ||
        product.images.some((image) => !isProductImage(image)),
    )
  ) {
    throw new Error("The backup contains duplicate IDs or invalid product details.");
  }

  return {
    version: 1,
    products,
    reservedSlugs: [...new Set([...value.reservedSlugs, ...slugs])],
    categories: [...new Set(value.categories.map((category) => category.trim()).filter(Boolean))].sort(),
    settings: {
      whatsappNumber: value.settings.whatsappNumber,
      instagramUrl: value.settings.instagramUrl,
    },
  };
}

export function readCatalog(): CatalogState {
  const saved = window.localStorage.getItem(catalogStorageKey);
  if (!saved) return createInitialCatalog();
  try {
    return validateCatalog(JSON.parse(saved) as unknown);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Your saved catalogue data is unreadable. Import a valid backup to restore it.");
    }
    throw error;
  }
}

export function writeCatalog(catalog: CatalogState): void {
  const validated = validateCatalog(catalog);
  try {
    window.localStorage.setItem(catalogStorageKey, JSON.stringify(validated));
    window.dispatchEvent(new Event(catalogEventName));
  } catch (error) {
    if (error instanceof DOMException && error.name === "QuotaExceededError") {
      throw new Error("Browser storage is full. Reduce image sizes or remove some images and try again.");
    }
    throw error;
  }
}

export function createProduct(catalog: CatalogState, values: NewProduct): Product {
  const productCode = values.productCode.trim();
  if (
    catalog.products.some(
      (product) => product.productCode.toLowerCase() === productCode.toLowerCase(),
    )
  ) {
    throw new Error("That product ID is already in use.");
  }

  const baseSlug = createSlugBase(values.name);
  let slug = baseSlug;
  for (let suffix = 2; catalog.reservedSlugs.includes(slug); suffix += 1) {
    slug = `${baseSlug}-${suffix}`;
  }
  const now = new Date().toISOString();
  const product = {
    ...values,
    id: crypto.randomUUID(),
    productCode,
    slug,
    image: values.images[0],
    createdAt: now,
    updatedAt: now,
  };
  writeCatalog({
    ...catalog,
    products: [product, ...catalog.products],
    reservedSlugs: [...catalog.reservedSlugs, slug],
    categories: [...new Set([...catalog.categories, values.category])].sort(),
  });
  return product;
}

export function updateProduct(
  catalog: CatalogState,
  id: string,
  values: NewProduct,
): Product {
  const current = catalog.products.find((product) => product.id === id);
  if (!current) throw new Error("Product not found. Reload and try again.");
  if (
    catalog.products.some(
      (product) =>
        product.id !== id &&
        product.productCode.toLowerCase() === values.productCode.trim().toLowerCase(),
    )
  ) {
    throw new Error("That product ID is already in use.");
  }
  const updated = {
    ...current,
    ...values,
    productCode: values.productCode.trim(),
    slug: current.slug,
    image: values.images[0],
    updatedAt: new Date().toISOString(),
  };
  writeCatalog({
    ...catalog,
    products: catalog.products.map((product) => (product.id === id ? updated : product)),
    categories: [...new Set([...catalog.categories, values.category])].sort(),
  });
  return updated;
}

export function removeProduct(catalog: CatalogState, id: string): void {
  if (!catalog.products.some((product) => product.id === id)) {
    throw new Error("Product not found. Reload and try again.");
  }
  writeCatalog({
    ...catalog,
    products: catalog.products.filter((product) => product.id !== id),
  });
}
