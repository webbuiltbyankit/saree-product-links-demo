"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { getWhatsAppContactUrl } from "@/lib/site";
import { useCatalog } from "@/lib/use-catalog";

export default function ProductLinks() {
  const { catalog, ready, error: catalogError } = useCatalog();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function copyLink(slug: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/products/${encodeURIComponent(slug)}`);
      setStatus("Product link copied.");
      setError("");
    } catch {
      setError("Could not copy the product link. Copy it from the product page instead.");
    }
  }

  if (!ready) return <p className="empty-state">Loading product links…</p>;
  const products = catalog.products.filter((product) => product.published);
  return <>
    <p className="section-intro">Each link opens its product page in this browser’s saved catalogue. Custom products are not synchronized to other devices.</p>
    {catalogError && <p className="form-error" role="alert">{catalogError}</p>}
    {status && <p className="form-success" role="status">{status}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {products.length === 0 ? <p className="empty-state">There are no published products to share yet.</p> : <div className="table-wrap">
      <table className="admin-table links-table">
        <thead><tr><th>Product Image</th><th>Product Name</th><th>Price</th><th>Product URL</th><th>Actions</th></tr></thead>
        <tbody>{products.map((product) => {
          const url = `${window.location.origin}/products/${encodeURIComponent(product.slug)}`;
          const whatsapp = getWhatsAppContactUrl(`View ${product.name} (${product.productCode}) — ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.price)}: ${url}`, catalog.settings.whatsappNumber);
          return <tr key={product.id}>
            <td><Image src={product.image} alt="" width={64} height={52} unoptimized className="link-thumb" /></td>
            <td><strong>{product.name}</strong></td>
            <td>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.price)}</td>
            <td><Link className="url-text" href={`/products/${product.slug}`} target="_blank">{url}</Link></td>
            <td><div className="action-buttons">
              <button className="button button-dark button-small" type="button" onClick={() => void copyLink(product.slug)}>Copy Link</button>
              <Link className="button button-light button-small" href={`/products/${product.slug}`} target="_blank">View</Link>
              <a className="button button-light button-small" href={whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
            </div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>}
  </>;
}
