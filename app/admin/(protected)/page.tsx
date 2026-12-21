import Link from "next/link";
import { getProductStats, getRecentProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [stats, recentProducts] = await Promise.all([
    getProductStats(),
    getRecentProducts(),
  ]);

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Dashboard</h1>
        </div>
      </div>
      <div className="stat-grid">
        <article className="stat-card"><span>Total products</span><strong>{stats.total}</strong></article>
        <article className="stat-card"><span>Published</span><strong>{stats.published}</strong></article>
        <article className="stat-card"><span>Unpublished</span><strong>{stats.unpublished}</strong></article>
        <article className="stat-card"><span>Out of stock</span><strong>{stats.outOfStock}</strong></article>
      </div>
      <div className="admin-callout">
        <div><h2>Manage your catalogue</h2><p>Add new arrivals, update product details, or share a saree link.</p></div>
        <Link className="button button-dark" href="/admin/products">Manage products</Link>
      </div>
      <section className="recent-products">
        <div className="section-heading">
          <div><p className="eyebrow">Catalogue activity</p><h2>Recently added</h2></div>
          <Link className="text-button" href="/admin/products">View all</Link>
        </div>
        {recentProducts.length === 0 ? (
          <p className="empty-state">No products have been added yet.</p>
        ) : (
          <ul className="recent-product-list">
            {recentProducts.map((product) => (
              <li key={product.id}>
                <span><strong>{product.name}</strong><small>{product.category} · {product.published ? "Published" : "Unpublished"}</small></span>
                <span>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.price)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
