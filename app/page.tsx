import Image from "next/image";
import Link from "next/link";
import { getPublishedProductsPage } from "@/lib/db";

export const dynamic = "force-dynamic";
const pageSize = 12;

type HomePageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const query = await searchParams;
  const rawPage = Array.isArray(query.page) ? query.page[0] : query.page;
  const requestedPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const { products, page, totalPages } = getPublishedProductsPage(requestedPage, pageSize);

  return (
    <main className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/">Saree House</Link>
        <Link className="admin-link" href="/admin">Admin Login</Link>
      </header>
      <section className="hero">
        <p className="eyebrow">A thoughtfully curated collection</p>
        <h1>Find a saree for every celebration.</h1>
        <p>Discover timeless weaves and graceful drapes, chosen with care.</p>
      </section>
      <section className="product-grid" aria-label="Sarees">
        {products.map((product) => (
          <article className="product-card" key={product.id}>
            <Link className="product-image-link" href={`/products/${product.slug}`}>
              <Image
                src={product.image}
                alt={product.name}
                width={720}
                height={560}
                className="product-image"
                unoptimized
              />
            </Link>
            <div className="product-card-content">
              <p className="product-category">{product.category}</p>
              <h2>{product.name}</h2>
              <p className="price">{formatPrice(product.price)}</p>
              <Link className="button button-dark" href={`/products/${product.slug}`}>
                View Product
              </Link>
            </div>
          </article>
        ))}
      </section>
      {products.length === 0 && (
        <p className="empty-state">There are no published sarees available right now.</p>
      )}
      {totalPages > 1 && (
        <nav className="pagination" aria-label="Product pages">
          {page > 1 && <Link className="button button-light" href={`/?page=${page - 1}`}>Previous</Link>}
          <span>Page {page} of {totalPages}</span>
          {page < totalPages && <Link className="button button-light" href={`/?page=${page + 1}`}>Next</Link>}
        </nav>
      )}
      <footer className="site-footer">Saree House · Product-link demonstration</footer>
    </main>
  );
}
