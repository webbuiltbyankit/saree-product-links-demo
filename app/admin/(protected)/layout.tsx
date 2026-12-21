import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link className="brand" href="/admin">Saree House Admin</Link>
        <form action="/api/admin/logout" method="post">
          <button className="text-button" type="submit">Log out</button>
        </form>
      </header>
      <div className="admin-layout">
        <nav className="admin-nav" aria-label="Admin navigation">
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/products">All Products</Link>
          <Link href="/admin/products?new=1">Add Product</Link>
          <Link href="/admin/categories">Categories</Link>
          <Link href="/admin/settings">Store Settings</Link>
          <Link href="/admin/backup">Backup / Restore</Link>
          <Link href="/admin/social-links">Product Links</Link>
        </nav>
        <section className="admin-content">{children}</section>
      </div>
    </main>
  );
}
