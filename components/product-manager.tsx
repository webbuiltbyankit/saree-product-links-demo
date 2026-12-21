"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useMemo, useState, type FormEvent } from "react";
import { createProduct, removeProduct, updateProduct, type NewProduct } from "@/lib/catalog";
import { imageFileToDataUrl } from "@/lib/product-form";
import { useCatalog } from "@/lib/use-catalog";
import type { Product } from "@/lib/products";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

function productUrl(slug: string): string {
  return `${window.location.origin}/products/${encodeURIComponent(slug)}`;
}

function whatsappUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  const recipient = /^[1-9]\d{7,14}$/.test(digits) ? digits : "";
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}

type ProductEditorProps = {
  product?: Product;
  categories: string[];
  busy: boolean;
  onSave: (values: NewProduct, product?: Product) => Promise<void>;
  onCancel: () => void;
};

function ProductEditor({ product, categories, busy, onSave, onCancel }: ProductEditorProps) {
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [imageError, setImageError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const productCode = String(form.get("productCode") ?? "").trim();
    const price = Number(form.get("price"));
    const originalPriceText = String(form.get("originalPrice") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const category = String(form.get("category") ?? "").trim();
    const fabric = String(form.get("fabric") ?? "").trim();
    const sareeType = String(form.get("sareeType") ?? "").trim();
    const color = String(form.get("color") ?? "").trim();
    const occasion = String(form.get("occasion") ?? "").trim();
    const specifications = String(form.get("specifications") ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, ...rest] = line.split(":");
        return { label: label.trim(), value: rest.join(":").trim() };
      });

    if (!name || !productCode || !category || !description || !images.length) {
      setImageError(images.length ? "Complete all required fields." : "Choose at least one product image.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setImageError("Enter a valid product price.");
      return;
    }
    const originalPrice = originalPriceText ? Number(originalPriceText) : null;
    if (
      originalPrice !== null &&
      (!Number.isFinite(originalPrice) || originalPrice < price)
    ) {
      setImageError("Original price must be greater than or equal to the current price.");
      return;
    }
    if (specifications.some((item) => !item.label || !item.value)) {
      setImageError("Write specifications as “Label: Value”, one per line.");
      return;
    }

    const values: NewProduct = {
      productCode,
      name,
      price,
      originalPrice,
      description,
      images,
      image: images[0],
      category,
      fabric,
      sareeType,
      color,
      occasion,
      specifications,
      stockStatus: form.get("stockStatus") === "out_of_stock" ? "out_of_stock" : "in_stock",
      published: form.get("published") === "true",
      featured: form.get("featured") === "true",
    };

    setImageError("");
    await onSave(values, product);
  }

  async function selectImages(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (images.length + files.length > 8) {
      setImageError("A product can have up to 8 images.");
      return;
    }
    try {
      const converted = await Promise.all(files.map(imageFileToDataUrl));
      setImages((current) => [...current, ...converted]);
      setImageError("");
    } catch (reason) {
      setImageError(reason instanceof Error ? reason.message : "Could not read the selected images.");
    }
  }

  const initialCode = product?.productCode ?? "";

  return (
    <form className="edit-form" onSubmit={(event) => void submit(event)}>
      <label>Product ID<input name="productCode" defaultValue={initialCode} maxLength={40} required /></label>
      <label>Product name<input name="name" defaultValue={product?.name} maxLength={120} required /></label>
      <label>Price (INR)<input name="price" type="number" min="0.01" step="0.01" defaultValue={product?.price} required /></label>
      <label>Original price (INR)<input name="originalPrice" type="number" min="0.01" step="0.01" defaultValue={product?.originalPrice ?? ""} /></label>
      <label>Category<input name="category" list="product-categories" defaultValue={product?.category} maxLength={80} required />
        <datalist id="product-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist>
      </label>
      <label>Fabric<input name="fabric" defaultValue={product?.fabric} maxLength={80} /></label>
      <label>Saree type<input name="sareeType" defaultValue={product?.sareeType} maxLength={80} /></label>
      <label>Colour<input name="color" defaultValue={product?.color} maxLength={60} /></label>
      <label>Occasion<input name="occasion" defaultValue={product?.occasion} maxLength={120} /></label>
      <label>Stock availability<select name="stockStatus" defaultValue={product?.stockStatus ?? "in_stock"}>
        <option value="in_stock">In stock</option><option value="out_of_stock">Out of stock</option>
      </select></label>
      <label>Publish status<select name="published" defaultValue={String(product?.published ?? true)}>
        <option value="true">Published</option><option value="false">Unpublished</option>
      </select></label>
      <label>Featured<select name="featured" defaultValue={String(product?.featured ?? false)}>
        <option value="false">No</option><option value="true">Yes</option>
      </select></label>
      <label className="wide-field">Description<textarea name="description" rows={3} maxLength={2000} defaultValue={product?.description} required /></label>
      <label className="wide-field">Specifications (one “Label: Value” per line)
        <textarea name="specifications" rows={3} defaultValue={product?.specifications.map((item) => `${item.label}: ${item.value}`).join("\n")} />
      </label>
      <label className="image-upload-field">
        Product images (JPG, PNG, WebP; up to 5 MB each, 8 images maximum)
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => void selectImages(event)} />
        <span className="field-note">Images are resized and stored in this browser’s local storage.</span>
        <span className="image-preview-list">
          {images.map((image, index) => (
            <span className="image-preview-item" key={`${index}-${image.slice(0, 30)}`}>
              <Image className="image-preview" src={image} alt={`Product image ${index + 1}`} width={140} height={110} unoptimized />
              <button className="text-button danger-link" type="button" onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                Remove image {index + 1}
              </button>
            </span>
          ))}
        </span>
        {imageError && <span className="form-error" role="alert">{imageError}</span>}
      </label>
      <div className="edit-actions">
        <button className="button button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : product ? "Save changes" : "Add product"}</button>
        <button className="button button-light" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default function ProductManager() {
  const { catalog, ready, error: catalogError, refresh } = useCatalog();
  const searchParams = useSearchParams();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(searchParams.get("new") === "1");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const categories = useMemo(() => catalog.categories, [catalog.categories]);

  async function save(values: NewProduct, product?: Product) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const saved = product
        ? updateProduct(catalog, product.id, values)
        : createProduct(catalog, values);
      refresh();
      setCreating(false);
      setEditingId(null);
      setMessage(product ? `${saved.name} updated.` : `${saved.name} added.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save product.");
    } finally {
      setBusy(false);
    }
  }

  function remove(product: Product) {
    if (!window.confirm(`Permanently remove "${product.name}"? Its link will show an unavailable product page.`)) return;
    try {
      removeProduct(catalog, product.id);
      refresh();
      setMessage(`${product.name} removed.`);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove product.");
    }
  }

  async function copyLink(product: Product) {
    try {
      await navigator.clipboard.writeText(productUrl(product.slug));
      setMessage("Product link copied.");
      setError("");
    } catch {
      setError("Could not copy the product link. Copy it from the View Product page.");
    }
  }

  if (!ready) return <p className="empty-state" aria-live="polite">Loading your browser catalogue…</p>;
  if (catalogError) return <>
    <p className="form-error" role="alert">{catalogError}</p>
    <p className="local-data-note">The saved catalogue is left untouched until you import a valid backup.</p>
    <Link className="button button-dark" href="/admin/backup">Open Backup / Restore</Link>
  </>;

  return (
    <>
      <p className="local-data-note">Changes are saved only in this browser. Export a backup before clearing browser data; product links do not sync to other devices.</p>
      <div className="manager-toolbar">
        <span className="muted">{catalog.products.length} product{catalog.products.length === 1 ? "" : "s"} in catalogue</span>
        <button className="button button-dark" type="button" onClick={() => { setError(""); setCreating((current) => !current); setEditingId(null); }} disabled={busy}>
          {creating ? "Close form" : "Add New Product"}
        </button>
      </div>
      {creating && <section className="new-product-panel">
        <h2>Add a new saree</h2>
        <ProductEditor categories={categories} busy={busy} onSave={save} onCancel={() => setCreating(false)} />
      </section>}
      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {catalog.products.length === 0 ? (
        <p className="empty-state">No products yet. Add a saree to begin your catalogue.</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table product-management-table">
            <thead><tr><th>Product</th><th>Price</th><th>Category</th><th>Stock</th><th>Published</th><th>Actions</th></tr></thead>
            <tbody>{catalog.products.map((product) => (
              <Fragment key={product.id}>
                <tr>
                  <td><div className="table-product">
                    <Image src={product.image} alt="" width={58} height={48} unoptimized />
                    <div><strong>{product.name}</strong><small>{product.productCode} · /{product.slug}</small></div>
                  </div></td>
                  <td>{formatPrice(product.price)}</td><td>{product.category}</td>
                  <td><span className={`stock-pill ${product.stockStatus}`}>{product.stockStatus === "in_stock" ? "In stock" : "Out of stock"}</span></td>
                  <td><span className={`stock-pill ${product.published ? "in_stock" : "out_of_stock"}`}>{product.published ? "Published" : "Unpublished"}</span></td>
                  <td><div className="row-actions">
                    <button className="text-button" type="button" disabled={busy} onClick={() => { setCreating(false); setEditingId(editingId === product.id ? null : product.id); }}>Edit</button>
                    <Link className="text-button" href={`/products/${product.slug}`} target="_blank">View product</Link>
                    <button className="text-button" type="button" onClick={() => void copyLink(product)}>Copy link</button>
                    <a className="text-button" href={whatsappUrl(catalog.settings.whatsappNumber, `View ${product.name} (${product.productCode}) — ${formatPrice(product.price)}: ${productUrl(product.slug)}`)} target="_blank" rel="noreferrer">Share on WhatsApp</a>
                    <button className="text-button danger-link" type="button" disabled={busy} onClick={() => remove(product)}>Remove</button>
                  </div></td>
                </tr>
                {editingId === product.id && <tr><td colSpan={6}>
                  <ProductEditor product={product} categories={categories} busy={busy} onSave={save} onCancel={() => setEditingId(null)} />
                </td></tr>}
              </Fragment>
            ))}</tbody>
          </table>
        </div>
      )}
      <p className="muted table-note">Product URLs stay stable when product details change. Deleted slugs remain reserved in this browser’s backup.</p>
    </>
  );
}
