import Image from "next/image";
import Link from "next/link";
import { getPublishedProducts, getPublishedProductsPage } from "@/lib/db";
import { getWhatsAppContactUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
const pageSize = 12;

type HomePageProps = {
  searchParams: Promise<{ page?: string | string[]; category?: string | string[] }>;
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
  const rawCategory = Array.isArray(query.category) ? query.category[0] : query.category;
  const category = rawCategory?.trim() || undefined;
  const requestedPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const [allProducts, catalogue] = await Promise.all([
    getPublishedProducts(),
    getPublishedProductsPage(requestedPage, pageSize, category),
  ]);
  const { products, page, totalPages, totalCount } = catalogue;
  const categories = [...new Set(allProducts.map((product) => product.category))].sort();
  const featuredProducts = allProducts.slice(0, 3);
  const instagramUrl = process.env.INSTAGRAM_URL;
  const whatsappUrl = getWhatsAppContactUrl("Hello, I would like to know more about your saree collection.");

  return (
    <main className="site-shell">
      <header className="site-header public-header">
        <Link className="brand" href="/">Saree House</Link>
        <nav className="public-nav" aria-label="Main navigation">
          <a href="#catalogue">Shop sarees</a>
          <a href="#contact">Contact</a>
          <Link className="admin-link" href="/admin">Admin Login</Link>
        </nav>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">The art of dressing beautifully</p>
          <h1>Tradition, woven for your every occasion.</h1>
          <p>Discover thoughtfully selected sarees, timeless craftsmanship, and a drape that feels like you.</p>
          <a className="button button-dark" href="#catalogue">Explore the collection</a>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-art-label">A little more you, in every weave</span>
        </div>
      </section>
      {categories.length > 0 && (
        <section className="category-section" aria-labelledby="category-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Find your weave</p>
              <h2 id="category-title">Shop by collection</h2>
            </div>
          </div>
          <div className="category-list">
            {categories.map((item) => (
              <Link
                className={`category-chip${category === item ? " selected" : ""}`}
                href={`/?category=${encodeURIComponent(item)}#catalogue`}
                key={item}
              >
                {item}
              </Link>
            ))}
            {category && <Link className="category-chip clear-filter" href="/#catalogue">View all</Link>}
          </div>
        </section>
      )}
      {featuredProducts.length > 0 && (
        <section className="featured-section" aria-labelledby="featured-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Handpicked for you</p>
              <h2 id="featured-title">Featured sarees</h2>
            </div>
          </div>
          <div className="product-grid featured-grid">
            {featuredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <Link className="product-image-link" href={`/products/${product.slug}`}>
                  <Image src={product.image} alt={product.name} width={720} height={560} className="product-image" unoptimized />
                </Link>
                <div className="product-card-content">
                  <p className="product-category">{product.category}</p>
                  <h3>{product.name}</h3>
                  <p className="price">{formatPrice(product.price)}</p>
                  <Link className="button button-light" href={`/products/${product.slug}`}>Discover this saree</Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      <section id="catalogue" className="catalogue-section" aria-labelledby="catalogue-title">
        <div className="section-heading catalogue-heading">
          <div>
            <p className="eyebrow">{category ? "Selected collection" : "The collection"}</p>
            <h2 id="catalogue-title">{category ?? "Sarees to treasure"}</h2>
          </div>
          <span className="muted">{totalCount} {totalCount === 1 ? "saree" : "sarees"}</span>
        </div>
      <div className="product-grid" aria-label="Sarees">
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
        {products.length === 0 && (
          <p className="empty-state">There are no published sarees in this collection right now.</p>
        )}
      </div>
      {totalPages > 1 && (
        <nav className="pagination" aria-label="Product pages">
          {page > 1 && (
            <Link className="button button-light" href={`/?${category ? `category=${encodeURIComponent(category)}&` : ""}page=${page - 1}#catalogue`}>
              Previous
            </Link>
          )}
          <span>Page {page} of {totalPages}</span>
          {page < totalPages && (
            <Link className="button button-light" href={`/?${category ? `category=${encodeURIComponent(category)}&` : ""}page=${page + 1}#catalogue`}>
              Next
            </Link>
          )}
        </nav>
      )}
      </section>
      <section id="contact" className="contact-section">
      <p className="eyebrow">A personal touch</p>
      <h2>Found a saree you love?</h2>
      <p>Message us to ask about sizing, availability, or placing an order.</p>
      <a className="button button-dark" href={whatsappUrl} target="_blank" rel="noreferrer">
        Chat with us on WhatsApp
      </a>
      </section>
      <footer className="site-footer public-footer">
      <Link className="brand" href="/">Saree House</Link>
      <p>Timeless drapes, thoughtfully chosen.</p>
      <div>
        <a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a>
        {instagramUrl && <a href={instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}
      </div>
      <small>© {new Date().getFullYear()} Saree House</small>
      </footer>
    </main>
  );
}
