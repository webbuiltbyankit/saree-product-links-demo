"use client";

import { useState, type FormEvent } from "react";
import { writeCatalog } from "@/lib/catalog";
import { useCatalog } from "@/lib/use-catalog";

export default function CategoriesPage() {
  const { catalog, ready, refresh, error: catalogError } = useCatalog();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const category = name.trim();
    if (!category) return;
    if (catalog.categories.some((item) => item.toLowerCase() === category.toLowerCase())) {
      setError("That category already exists.");
      return;
    }
    try {
      writeCatalog({ ...catalog, categories: [...catalog.categories, category].sort() });
      refresh();
      setName("");
      setError("");
      setMessage(`${category} added.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this category.");
    }
  }

  function removeCategory(category: string) {
    if (catalog.products.some((product) => product.category === category)) {
      setError("This category is used by products. Change those products before removing it.");
      return;
    }
    try {
      writeCatalog({ ...catalog, categories: catalog.categories.filter((item) => item !== category) });
      refresh();
      setError("");
      setMessage(`${category} removed.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove this category.");
    }
  }

  if (!ready) return <p className="empty-state">Loading categories…</p>;
  if (catalogError) return <p className="form-error" role="alert">{catalogError} Restore a valid file in <a href="/admin/backup">Backup / Restore</a> before changing categories.</p>;
  return <>
    <div className="admin-page-heading"><div><p className="eyebrow">Catalogue organization</p><h1>Categories</h1></div></div>
    <p className="local-data-note">Categories and products are saved in this browser only.</p>
    {message && <p className="form-success" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <form className="category-form" onSubmit={addCategory}>
      <label>New category<input value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={80} required /></label>
      <button className="button button-dark" type="submit">Add category</button>
    </form>
    {catalog.categories.length === 0 ? <p className="empty-state">No categories have been created.</p> : <ul className="category-admin-list">
      {catalog.categories.map((category) => <li key={category}>
        <span><strong>{category}</strong><small>{catalog.products.filter((product) => product.category === category).length} products</small></span>
        <button className="text-button danger-link" type="button" onClick={() => removeCategory(category)}>Remove</button>
      </li>)}
    </ul>}
  </>;
}
