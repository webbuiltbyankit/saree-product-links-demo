import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import LoginForm from "@/components/login-form";

export const metadata: Metadata = { title: "Admin Login | Saree House" };

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) redirect("/admin");
  return (
    <main className="login-page">
      <Link className="brand" href="/">Saree House</Link>
      <LoginForm />
    </main>
  );
}
