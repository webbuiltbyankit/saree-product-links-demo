import ProductLinks from "@/components/product-links";

export default function SocialLinksPage() {
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Shareable product URLs</p>
          <h1>Social Media Product Links</h1>
        </div>
      </div>
      <ProductLinks />
    </>
  );
}
