import Link from "next/link";

export default function NotFound() {
  return (
    <main className="site-shell not-found">
      <p className="eyebrow">404 · Saree House</p>
      <h1>Product Not Found</h1>
      <p>This saree link may be incorrect or the product is no longer available.</p>
      <Link className="button button-dark" href="/">Browse all sarees</Link>
    </main>
  );
}
