"use client";

import Link from "next/link";
import { useCatalog } from "@/lib/use-catalog";

function price(value: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export default function AdminDashboard() {
  const { catalog, ready, error } = useCatalog();
  const products = catalog.products;
  const stats = {
    total: products.length,
    active: products.filter((product) => product.published).length,
    featured: products.filter((product) => product.featured).length,
    outOfStock: products.filter((product) => product.stockStatus === "out_of_stock").length,
  };
  const recent = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  if (!ready) return <p className="empty-state">Loading your browser catalogue…</p>;
  return <>
    <div className="admin-page-heading"><div><p className="eyebrow">Overview</p><h1>Dashboard</h1></div></div>
    <p className="local-data-note">Demo data and admin changes are stored only in this browser.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="stat-grid">
      <article className="stat-card"><span>Total products</span><strong>{stats.total}</strong></article>
      <article className="stat-card"><span>Active products</span><strong>{stats.active}</strong></article>
      <article className="stat-card"><span>Featured products</span><strong>{stats.featured}</strong></article>
      <article className="stat-card"><span>Out of stock</span><strong>{stats.outOfStock}</strong></article>
    </div>
    <div className="admin-callout"><div><h2>Manage your catalogue</h2><p>Add new arrivals, update product details, or share a saree link.</p></div><Link className="button button-dark" href="/admin/products">Manage products</Link></div>
    <section className="recent-products">
      <div className="section-heading"><div><p className="eyebrow">Catalogue activity</p><h2>Recently added</h2></div><Link className="text-button" href="/admin/products">View all</Link></div>
      {recent.length === 0 ? <p className="empty-state">No products have been added yet.</p> : <ul className="recent-product-list">
        {recent.map((product) => <li key={product.id}><span><strong>{product.name}</strong><small>{product.category} · {product.published ? "Published" : "Unpublished"}</small></span><span>{price(product.price)}</span></li>)}
      </ul>}
    </section>
  </>;
}
