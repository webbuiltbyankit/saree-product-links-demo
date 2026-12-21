"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/lib/products";

type LinkedProduct = Product & { url: string };

export default function ProductLinks({ products }: { products: LinkedProduct[] }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [copiedSlug, setCopiedSlug] = useState("");

  async function copyLink(product: LinkedProduct) {
    setStatus("");
    setError("");
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser. Copy the URL from the table.");
      }
      await navigator.clipboard.writeText(product.url);
      setCopiedSlug(product.slug);
      setStatus("Product link copied successfully!");
    } catch (reason) {
      setCopiedSlug("");
      setError(reason instanceof Error ? reason.message : "Could not copy the product link.");
    }
  }

  return (
    <>
      <p className="section-intro">Each link opens its exact product page. Copy a link to share it, or preview the page in a new tab.</p>
      {status && <p className="form-success" role="status">{status}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {products.length === 0 ? (
        <p className="empty-state">There are no published products to share yet.</p>
      ) : (
      <div className="table-wrap">
        <table className="admin-table links-table">
          <thead><tr><th>Product Image</th><th>Product Name</th><th>Price</th><th>Product URL</th><th>Actions</th></tr></thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td><Image src={product.image} alt="" width={64} height={52} unoptimized className="link-thumb" /></td>
                <td><strong>{product.name}</strong></td>
                <td>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.price)}</td>
                <td><a className="url-text" href={product.url} target="_blank" rel="noreferrer">{product.url}</a></td>
                <td>
                  <div className="action-buttons">
                    <button className="button button-dark button-small" type="button" onClick={() => copyLink(product)}>
                      {copiedSlug === product.slug ? "Copied!" : "Copy Link"}
                    </button>
                    <a className="button button-light button-small" href={product.url} target="_blank" rel="noreferrer">View Product</a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </>
  );
}
