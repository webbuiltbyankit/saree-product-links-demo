import "server-only";

export function getSiteUrl(): string {
  const value = process.env.SITE_URL ?? "http://localhost:3000";
  return value.replace(/\/+$/, "");
}

export function getProductUrl(slug: string): string {
  return `${getSiteUrl()}/products/${encodeURIComponent(slug)}`;
}
