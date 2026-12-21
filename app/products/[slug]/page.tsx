"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import ProductShare from "@/components/product-share";
import { getProductUrl, getWhatsAppOrderUrl } from "@/lib/site";
import { useCatalog } from "@/lib/use-catalog";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);
}

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { catalog, ready, error } = useCatalog();
  const product = catalog.products.find((item) => item.slug === slug && item.published);
  const [selectedImage, setSelectedImage] = useState(0);
  const related = useMemo(() => catalog.products.filter((item) => item.published && item.slug !== slug && item.category === product?.category).slice(0, 3), [catalog.products, slug, product?.category]);

  if (!ready) return <main className="site-shell"><p className="empty-state">Loading product…</p></main>;
  if (!product) {
    return <main className="site-shell not-found">
      <p className="eyebrow">Product unavailable</p><h1>This saree isn’t available here</h1>
      <p>{error || "This product may have been deleted, or this browser does not have the product’s local catalogue data."}</p>
      <p className="local-data-note">Admin-created products and their images are stored only in the browser that created them. A shared URL will not transfer that data to another device.</p>
      <Link className="button button-dark" href="/">Browse available sarees</Link>
    </main>;
  }

  const url = getProductUrl(product.slug, window.location.origin);
  const enquiryUrl = getWhatsAppOrderUrl(product, url, catalog.settings.whatsappNumber);

  return (
    <main className="site-shell">
      <header className="site-header"><Link className="brand" href="/">Saree House</Link><Link className="admin-link" href="/">All sarees</Link></header>
      <article className="product-detail">
        <div>
          <div className="detail-image-wrap">
            <Image src={product.images[selectedImage] ?? product.image} alt={product.name} width={1000} height={900} className="detail-image" priority unoptimized />
          </div>
          {product.images.length > 1 && <div className="detail-thumbnails" aria-label="Product images">
            {product.images.map((image, index) => <button type="button" key={`${index}-${image.slice(0, 30)}`} className={index === selectedImage ? "selected" : ""} onClick={() => setSelectedImage(index)} aria-label={`Show product image ${index + 1}`}>
              <Image src={image} alt="" width={90} height={70} unoptimized />
            </button>)}
          </div>}
        </div>
        <div className="detail-copy">
          <p className="product-category">{product.category} · {product.productCode}</p>
          <h1>{product.name}</h1>
          <p className="detail-price">{formatPrice(product.price)} {product.originalPrice && <del>{formatPrice(product.originalPrice)}</del>}</p>
          <p className="detail-description">{product.description}</p>
          <p className={`stock ${product.stockStatus}`}>{product.stockStatus === "in_stock" ? "In stock" : "Currently out of stock"}</p>
          <a className="button button-dark" href={enquiryUrl} target="_blank" rel="noreferrer">Enquire on WhatsApp</a>
          <ProductShare name={product.name} url={url} whatsappUrl={enquiryUrl} />
          <dl className="product-specifications">
            {[
              ["Fabric", product.fabric],
              ["Saree type", product.sareeType],
              ["Colour", product.color],
              ["Occasion", product.occasion],
              ...product.specifications.map((specification) => [specification.label, specification.value]),
            ].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          <Link className="back-link" href="/">← Back to all sarees</Link>
        </div>
      </article>
      {related.length > 0 && <section className="related-products">
        <div className="section-heading"><div><p className="eyebrow">More to love</p><h2>Related sarees</h2></div></div>
        <div className="product-grid">{related.map((item) => <article className="product-card" key={item.id}>
          <Link className="product-image-link" href={`/products/${item.slug}`}><Image src={item.image} alt={item.name} width={720} height={560} className="product-image" unoptimized /></Link>
          <div className="product-card-content"><p className="product-category">{item.category}</p><h2>{item.name}</h2><p className="price">{formatPrice(item.price)}</p><Link className="button button-light" href={`/products/${item.slug}`}>View product</Link></div>
        </article>)}</div>
      </section>}
    </main>
  );
}
