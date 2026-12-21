export function getSiteUrl(origin?: string): string {
  if (origin) return origin.replace(/\/+$/, "");
  return "http://localhost:3000";
}

export function getProductUrl(slug: string, origin?: string): string {
  return `${getSiteUrl(origin)}/products/${encodeURIComponent(slug)}`;
}

export function getWhatsAppOrderUrl(product: {
  name: string;
  productCode: string;
  price: number;
  slug: string;
}, url = getProductUrl(product.slug), number = ""): string {
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(product.price);
  const message = `Hello, I would like to enquire about ${product.name} (ID: ${product.productCode}) at ${price}. Product link: ${url}`;
  return getWhatsAppContactUrl(message, number);
}

export function getWhatsAppContactUrl(message: string, number = ""): string {
  const configuredNumber = number.replace(/\D/g, "");
  if (configuredNumber && !/^[1-9]\d{7,14}$/.test(configuredNumber)) {
    throw new Error("WHATSAPP_NUMBER must be an international phone number with country code.");
  }
  return `https://wa.me/${configuredNumber}?text=${encodeURIComponent(message)}`;
}
