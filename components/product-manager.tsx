"use client";

import Image from "next/image";
import {
  Fragment,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { allowedImageTypes, maxImageBytes } from "@/lib/product-form";
import type { Product } from "@/lib/products";

type CloudinarySignature = {
  cloudName: string;
  apiKey: string;
  assetFolder: string;
  allowedFormats: string;
  timestamp: number;
  signature: string;
};

type CloudinaryUpload = { secure_url: string; public_id: string };

async function uploadImageToCloudinary(file: File): Promise<CloudinaryUpload> {
  const signatureResponse = await fetch("/api/admin/cloudinary-signature", { method: "POST" });
  const signatureResult = (await signatureResponse.json()) as
    | CloudinarySignature
    | { error?: string };
  if (!signatureResponse.ok || !("signature" in signatureResult)) {
    throw new Error(
      "error" in signatureResult
        ? signatureResult.error ?? "Could not authorize the image upload."
        : "Could not authorize the image upload.",
    );
  }

  const uploadForm = new FormData();
  uploadForm.set("file", file);
  uploadForm.set("api_key", signatureResult.apiKey);
  uploadForm.set("timestamp", String(signatureResult.timestamp));
  uploadForm.set("signature", signatureResult.signature);
  uploadForm.set("asset_folder", signatureResult.assetFolder);
  uploadForm.set("use_asset_folder_as_public_id_prefix", "true");
  uploadForm.set("allowed_formats", signatureResult.allowedFormats);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signatureResult.cloudName)}/image/upload`,
    { method: "POST", body: uploadForm },
  );
  const result = (await response.json()) as
    | CloudinaryUpload
    | { error?: { message?: string } };
  if (!response.ok || !("secure_url" in result) || !("public_id" in result)) {
    throw new Error(
      "error" in result
        ? result.error?.message ?? "Cloudinary rejected the image upload."
        : "Cloudinary rejected the image upload.",
    );
  }
  return result;
}

type ProductEditorProps = {
  product?: Product;
  busy: boolean;
  onSave: (form: FormData, product?: Product) => void;
  onCancel: () => void;
};

function ProductEditor({ product, busy, onSave, onCancel }: ProductEditorProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(selectedImage);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product && !selectedImage) {
      setImageError("Choose an image from your device or take a photo.");
      return;
    }
    const form = new FormData(event.currentTarget);
    setImageError("");
    if (product) {
      form.set("currentImage", product.image);
      form.set("currentImagePublicId", product.imagePublicId ?? "");
    }
    onSave(form, product);
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;
    const form = input.form;
    if (form) {
      const otherField = input.name === "image" ? "cameraImage" : "image";
      const otherInput = form.elements.namedItem(otherField);
      if (otherInput instanceof HTMLInputElement) otherInput.value = "";
    }
    setSelectedImage(file);
    setImageError("");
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
        <span className="image-input-options">
          <span>
            Choose from gallery
            <input
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={chooseImage}
            />
          </span>
          <span>
            Take a photo
            <input
              name="cameraImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={chooseImage}
            />
          </span>
        </span>
        {(previewUrl || product) && (
          <Image
            className="image-preview"
            src={previewUrl || (product ? product.image : "")}
            alt="Selected product preview"
            width={180}
            height={140}
            unoptimized
          />
        )}
        {imageError && <span className="form-error" role="alert">{imageError}</span>}
        {product && <span className="field-note">Leave both inputs empty to keep the current image.</span>}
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
    try {
      const selectedImage = [form.get("image"), form.get("cameraImage")].find(
        (value): value is File => value instanceof File && value.size > 0,
      );
      if (selectedImage) {
        if (!allowedImageTypes[selectedImage.type]) {
          throw new Error("Upload a JPG, PNG, or WebP image.");
        }
        if (selectedImage.size > maxImageBytes) {
          throw new Error("Images must be 5 MB or smaller.");
        }
        const uploaded = await uploadImageToCloudinary(selectedImage);
        form.delete("image");
        form.delete("cameraImage");
        form.set("imageUrl", uploaded.secure_url);
        form.set("imagePublicId", uploaded.public_id);
      } else {
        form.delete("image");
        form.delete("cameraImage");
      }

      const endpoint = product
        ? `/api/admin/products/${encodeURIComponent(product.id)}`
        : "/api/admin/products";
      const response = await fetch(endpoint, { method: product ? "PUT" : "POST", body: form });
      const result = (await response.json()) as {
        product?: Product;
        url?: string;
        error?: string;
        warning?: string;
      };
      const savedProduct = result.product;
      if (!response.ok || !savedProduct) {
        setError(result.error ?? "Unable to save product.");
        return;
      }

      if (product) {
        setItems((current) =>
          current.map((item) => item.id === product.id ? savedProduct : item),
        );
        setEditingId(null);
        setMessage(result.warning ?? `${savedProduct.name} updated successfully.`);
      } else {
        if (!result.url) {
          setError("Product saved, but the server did not return its shareable URL.");
          return;
        }
        setItems((current) => [savedProduct, ...current]);
        setCreating(false);
        setMessage(`${savedProduct.name} added successfully.`);
        setGeneratedUrl(result.url);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save product.");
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
      const result = (await response.json()) as { error?: string; warning?: string };
      if (!response.ok) {
        setError(result.error ?? "Unable to remove product.");
        return;
      }
      setItems((current) => current.filter((item) => item.id !== product.id));
      setMessage(
        result.warning ??
          `${product.name} removed. Its old link now shows Product Not Found.`,
      );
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
