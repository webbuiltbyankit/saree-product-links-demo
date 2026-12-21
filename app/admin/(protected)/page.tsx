import Link from "next/link";
import { getProductStats } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function AdminDashboard() {
  const stats = getProductStats();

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
        <article className="stat-card"><span>Active / published</span><strong>{stats.published}</strong></article>
        <article className="stat-card"><span>Out of stock</span><strong>{stats.outOfStock}</strong></article>
      </div>
      <div className="admin-callout">
        <div><h2>Manage your catalogue</h2><p>Add new arrivals, update product details, or share a saree link.</p></div>
        <Link className="button button-dark" href="/admin/products">Manage products</Link>
      </div>
    </>
  );
}
