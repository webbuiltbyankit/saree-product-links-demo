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
          <Link href="/admin/products">Manage Products</Link>
          <Link href="/admin/social-links">Social Media Product Links</Link>
        </nav>
        <section className="admin-content">{children}</section>
      </div>
    </main>
  );
}
