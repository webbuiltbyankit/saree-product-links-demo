import ProductLinks from "@/components/product-links";
import { getPublishedProducts } from "@/lib/db";
import { getProductUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function SocialLinksPage() {
  const publishedProducts = await getPublishedProducts();
  const products = publishedProducts.map((product) => ({
    ...product,
    url: getProductUrl(product.slug),
  }));
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Shareable product URLs</p>
          <h1>Social Media Product Links</h1>
        </div>
      </div>
      <ProductLinks products={products} />
    </>
  );
}
