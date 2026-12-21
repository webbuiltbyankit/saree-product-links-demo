"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { getWhatsAppContactUrl } from "@/lib/site";
import { useCatalog } from "@/lib/use-catalog";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

function ProductCard({ product }: { product: import("@/lib/products").Product }) {
  return (
    <article className="product-card">
      <Link className="product-image-link" href={`/products/${product.slug}`}>
        <Image src={product.image} alt={product.name} width={720} height={560} className="product-image" unoptimized />
      </Link>
      <div className="product-card-content">
        <p className="product-category">{product.category}</p>
        <h2>{product.name}</h2>
        <p className="price">{formatPrice(product.price)}</p>
        <Link className="button button-dark" href={`/products/${product.slug}`}>View Product</Link>
      </div>
    </article>
  );
}

export default function HomePage() {
  const { catalog, ready, error } = useCatalog();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const products = catalog.products.filter((product) => product.published);
  const categories = catalog.categories;
  const featuredProducts = products.filter((product) => product.featured);
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const minimum = minimumPrice === "" ? 0 : Number(minimumPrice);
    const maximum = maximumPrice === "" ? Infinity : Number(maximumPrice);
    return products.filter((product) =>
      (!query || `${product.name} ${product.category} ${product.productCode} ${product.fabric} ${product.color}`.toLowerCase().includes(query)) &&
      (!category || product.category === category) &&
      product.price >= minimum &&
      product.price <= maximum,
    );
  }, [products, search, category, minimumPrice, maximumPrice]);
  const whatsappUrl = getWhatsAppContactUrl(
    "Hello, I would like to know more about your saree collection.",
    catalog.settings.whatsappNumber,
  );

  return (
    <main className="site-shell">
      <header className="site-header public-header">
        <Link className="brand" href="/">Saree House</Link>
        <nav className="public-nav" aria-label="Main navigation">
          <a href="#catalogue">Shop sarees</a><a href="#contact">Contact</a>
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
        <div className="hero-art" aria-hidden="true"><span className="hero-art-label">A little more you, in every weave</span></div>
      </section>
      {categories.length > 0 && <section className="category-section" aria-labelledby="category-title">
        <div className="section-heading"><div><p className="eyebrow">Find your weave</p><h2 id="category-title">Shop by collection</h2></div></div>
        <div className="category-list">
          <button type="button" className={`category-chip${category === "" ? " selected" : ""}`} onClick={() => setCategory("")}>All sarees</button>
          {categories.map((item) => <button type="button" className={`category-chip${category === item ? " selected" : ""}`} onClick={() => setCategory(category === item ? "" : item)} key={item}>{item}</button>)}
        </div>
      </section>}
      {featuredProducts.length > 0 && <section className="featured-section" aria-labelledby="featured-title">
        <div className="section-heading"><div><p className="eyebrow">Handpicked for you</p><h2 id="featured-title">Featured sarees</h2></div></div>
        <div className="product-grid featured-grid">{featuredProducts.slice(0, 3).map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </section>}
      <section id="catalogue" className="catalogue-section" aria-labelledby="catalogue-title">
        <div className="section-heading catalogue-heading">
          <div><p className="eyebrow">The collection</p><h2 id="catalogue-title">{category || "Sarees to treasure"}</h2></div>
          <span className="muted">{filteredProducts.length} sarees</span>
        </div>
        <div className="catalogue-filters">
          <label>Search sarees<input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Name, type, colour…" /></label>
          <label>Minimum price<input type="number" min="0" value={minimumPrice} onChange={(event) => setMinimumPrice(event.currentTarget.value)} placeholder="Any" /></label>
          <label>Maximum price<input type="number" min="0" value={maximumPrice} onChange={(event) => setMaximumPrice(event.currentTarget.value)} placeholder="Any" /></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {!ready ? <p className="empty-state">Loading the saree collection…</p> : filteredProducts.length ? (
          <div className="product-grid" aria-label="Sarees">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : <p className="empty-state">There are no sarees matching these filters right now.</p>}
      </section>
      <section id="contact" className="contact-section">
        <p className="eyebrow">A personal touch</p><h2>Found a saree you love?</h2>
        <p>Message us to ask about sizing, availability, or placing an order.</p>
        <a className="button button-dark" href={whatsappUrl} target="_blank" rel="noreferrer">Chat with us on WhatsApp</a>
      </section>
      <footer className="site-footer public-footer">
        <Link className="brand" href="/">Saree House</Link><p>Timeless drapes, thoughtfully chosen.</p>
        <div><a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a>{catalog.settings.instagramUrl && <a href={catalog.settings.instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}</div>
        <small>© {new Date().getFullYear()} Saree House</small>
      </footer>
    </main>
  );
}
