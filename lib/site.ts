import "server-only";

export function getSiteUrl(): string {
  const vercelDomain =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  const value =
    process.env.SITE_URL ??
    (vercelDomain ? `https://${vercelDomain}` : "http://localhost:3000");
  return value.replace(/\/+$/, "");
}

export function getProductUrl(slug: string): string {
  return `${getSiteUrl()}/products/${encodeURIComponent(slug)}`;
}

export function getWhatsAppOrderUrl(product: {
  name: string;
  price: number;
  slug: string;
}): string {
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(product.price);
  const message = `Hello, I would like to order ${product.name} (${price}). Product link: ${getProductUrl(product.slug)}`;
  return getWhatsAppContactUrl(message);
}

export function getWhatsAppContactUrl(message: string): string {
  const configuredNumber = process.env.WHATSAPP_NUMBER?.replace(/\D/g, "") ?? "";
  if (configuredNumber && !/^[1-9]\d{7,14}$/.test(configuredNumber)) {
    throw new Error("WHATSAPP_NUMBER must be an international phone number with country code.");
  }
  return `https://wa.me/${configuredNumber}?text=${encodeURIComponent(message)}`;
}
