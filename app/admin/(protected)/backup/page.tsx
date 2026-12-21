"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { validateCatalog, writeCatalog } from "@/lib/catalog";
import { useCatalog } from "@/lib/use-catalog";

export default function BackupPage() {
  const { catalog, ready, refresh, error: catalogError } = useCatalog();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function exportBackup() {
    try {
      const contents = JSON.stringify(catalog, null, 2);
      const file = new Blob([contents], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `saree-house-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("JSON backup downloaded.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not export the catalogue.");
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    try {
      const imported = validateCatalog(JSON.parse(await file.text()) as unknown);
      if (!window.confirm(`Replace this browser’s ${catalog.products.length} products with ${imported.products.length} products from the backup? This cannot be undone.`)) return;
      writeCatalog(imported);
      refresh();
      setMessage("Backup restored successfully.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not restore this backup.");
    }
  }

  if (!ready) return <p className="empty-state">Loading backup data…</p>;
  return <>
    <div className="admin-page-heading"><div><p className="eyebrow">Data portability</p><h1>Backup / Restore</h1></div></div>
    <p className="local-data-note">Products and uploaded image data are stored only in this browser. Export the JSON file regularly and keep it somewhere safe. Backups can include large embedded image data.</p>
    {catalogError && <p className="form-error" role="alert">{catalogError}</p>}
    {message && <p className="form-success" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="backup-card">
      <h2>Export catalogue</h2><p>{catalog.products.length} products, {catalog.categories.length} categories, and store settings will be included.</p>
      <button className="button button-dark" type="button" onClick={exportBackup} disabled={Boolean(catalogError)}>Download JSON backup</button>
    </section>
    <section className="backup-card">
      <h2>Restore catalogue</h2><p>Import a JSON backup from this demo. Restoring replaces the current browser data only after validation and confirmation.</p>
      <input ref={inputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={(event) => void importBackup(event)} />
      <button className="button button-light" type="button" onClick={() => inputRef.current?.click()}>Choose JSON backup</button>
    </section>
  </>;
}
