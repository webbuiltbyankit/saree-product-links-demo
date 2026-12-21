"use client";

import Image from "next/image";
import { Fragment, useState, type FormEvent } from "react";
import type { Product } from "@/lib/products";

type ProductEditorProps = {
  product?: Product;
  busy: boolean;
  onSave: (form: FormData, product?: Product) => void;
  onCancel: () => void;
};

function ProductEditor({ product, busy, onSave, onCancel }: ProductEditorProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (product) form.set("currentImage", product.image);
    onSave(form, product);
  }

  return (
    <form className="edit-form" onSubmit={submit}>
      <label>Product name<input name="name" defaultValue={product?.name} maxLength={120} required /></label>
      <label>Price (INR)<input name="price" type="number" min="0.01" step="0.01" defaultValue={product?.price} required /></label>
      <label>Description<textarea name="description" rows={3} maxLength={2000} defaultValue={product?.description} required /></label>
      <label>Category<input name="category" defaultValue={product?.category} maxLength={80} required /></label>
      <label>Stock availability
        <select name="stockStatus" defaultValue={product?.stockStatus ?? "in_stock"}>
          <option value="in_stock">In stock</option>
          <option value="out_of_stock">Out of stock</option>
        </select>
      </label>
      <label>Publish status
        <select name="published" defaultValue={String(product?.published ?? true)}>
          <option value="true">Published</option>
          <option value="false">Unpublished</option>
        </select>
      </label>
      <label className="image-upload-field">
        Product image (JPG, PNG, WebP; up to 5 MB)
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={!product} />
        {product && <span className="field-note">Leave empty to keep the current image.</span>}
      </label>
      <div className="edit-actions">
        <button className="button button-dark" type="submit" disabled={busy}>
          {busy ? "Saving…" : product ? "Save changes" : "Add product"}
        </button>
        <button className="button button-light" type="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function ProductManager({ products }: { products: Product[] }) {
  const [items, setItems] = useState(products);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveProduct(form: FormData, product?: Product) {
    setMessage("");
    setGeneratedUrl("");
    setError("");
    setBusy(true);
    const endpoint = product
      ? `/api/admin/products/${encodeURIComponent(product.id)}`
      : "/api/admin/products";
    try {
      const response = await fetch(endpoint, { method: product ? "PUT" : "POST", body: form });
      const result = (await response.json()) as {
        product?: Product;
        url?: string;
        error?: string;
      };
      if (!response.ok || !result.product) {
        setError(result.error ?? "Unable to save product.");
        return;
      }

      if (product) {
        setItems((current) =>
          current.map((item) => item.id === product.id ? result.product! : item),
        );
        setEditingId(null);
        setMessage(`${result.product.name} updated successfully.`);
      } else {
        setItems((current) => [result.product!, ...current]);
        setCreating(false);
        setMessage(`${result.product.name} added successfully.`);
        setGeneratedUrl(result.url ?? "");
      }
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(`Permanently remove "${product.name}"? Its product URL will become unavailable.`)) {
      return;
    }

    setMessage("");
    setGeneratedUrl("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Unable to remove product.");
        return;
      }
      setItems((current) => current.filter((item) => item.id !== product.id));
      setMessage(`${product.name} removed. Its old link now shows Product Not Found.`);
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="manager-toolbar">
        <span className="muted">{items.length} product{items.length === 1 ? "" : "s"} in catalogue</span>
        <button
          className="button button-dark"
          type="button"
          onClick={() => { setError(""); setCreating((current) => !current); setEditingId(null); }}
          disabled={busy}
        >
          {creating ? "Close form" : "Add New Product"}
        </button>
      </div>
      {creating && (
        <section className="new-product-panel">
          <h2>Add a new saree</h2>
          <ProductEditor
            busy={busy}
            onSave={saveProduct}
            onCancel={() => setCreating(false)}
          />
        </section>
      )}
      {message && <p className="form-success" role="status">{message}</p>}
      {generatedUrl && (
        <p className="generated-link">
          Product URL: <a href={generatedUrl} target="_blank" rel="noreferrer">{generatedUrl}</a>
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="table-wrap">
        <table className="admin-table product-management-table">
          <thead>
            <tr>
              <th>Product</th><th>Price</th><th>Category</th><th>Stock</th><th>Published</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((product) => (
              <Fragment key={product.id}>
                <tr>
                  <td>
                    <div className="table-product">
                      <Image src={product.image} alt="" width={58} height={48} unoptimized />
                      <div><strong>{product.name}</strong><small>/{product.slug}</small></div>
                    </div>
                  </td>
                  <td>{new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                    maximumFractionDigits: 0,
                  }).format(product.price)}</td>
                  <td>{product.category}</td>
                  <td><span className={`stock-pill ${product.stockStatus}`}>
                    {product.stockStatus === "in_stock" ? "In stock" : "Out of stock"}
                  </span></td>
                  <td><span className={`stock-pill ${product.published ? "in_stock" : "out_of_stock"}`}>
                    {product.published ? "Published" : "Unpublished"}
                  </span></td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="text-button"
                        type="button"
                        disabled={busy}
                        onClick={() => { setError(""); setCreating(false); setEditingId(editingId === product.id ? null : product.id); }}
                      >
                        Edit
                      </button>
                      <button
                        className="text-button danger-link"
                        type="button"
                        disabled={busy}
                        onClick={() => removeProduct(product)}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
                {editingId === product.id && (
                  <tr>
                    <td colSpan={6}>
                      <ProductEditor
                        product={product}
                        busy={busy}
                        onSave={saveProduct}
                        onCancel={() => setEditingId(null)}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted table-note">Product URLs stay stable when names change. Deleted slugs are never reused.</p>
    </>
  );
}
