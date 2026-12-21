import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductShare from "@/components/product-share";
import { getPublishedProductBySlug } from "@/lib/db";
import { getProductUrl, getSiteUrl, getWhatsAppOrderUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type ProductPageProps = { params: Promise<{ slug: string }> };

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) return { title: "Product Not Found | Saree House" };

  const url = getProductUrl(product.slug);
  const image = product.image.startsWith("http")
    ? product.image
    : `${getSiteUrl()}${product.image.startsWith("/") ? "" : "/"}${product.image}`;

  return {
    title: `${product.name} | Saree House`,
    description: product.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: product.name,
      description: product.description,
      url,
      images: [{ url: image, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.description,
      images: [image],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) notFound();

  return (
    <main className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/">Saree House</Link>
        <Link className="admin-link" href="/">All sarees</Link>
      </header>
      <article className="product-detail">
        <div className="detail-image-wrap">
          <Image
            src={product.image}
            alt={product.name}
            width={1000}
            height={900}
            className="detail-image"
            priority
            unoptimized
          />
        </div>
        <div className="detail-copy">
          <p className="product-category">{product.category}</p>
          <h1>{product.name}</h1>
          <p className="detail-price">{formatPrice(product.price)}</p>
          <p className="detail-description">{product.description}</p>
          <p className={`stock ${product.stockStatus}`}>
            {product.stockStatus === "in_stock" ? "In stock" : "Currently out of stock"}
          </p>
          <a
            className="button button-dark"
            href={getWhatsAppOrderUrl(product)}
            target="_blank"
            rel="noreferrer"
          >
            Order on WhatsApp
          </a>
          <ProductShare
            name={product.name}
            url={getProductUrl(product.slug)}
            whatsappUrl={getWhatsAppOrderUrl(product)}
          />
          <Link className="back-link" href="/">← Back to all sarees</Link>
        </div>
      </article>
    </main>
  );
}
