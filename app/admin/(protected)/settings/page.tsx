"use client";

import { useEffect, useState, type FormEvent } from "react";
import { writeCatalog } from "@/lib/catalog";
import { useCatalog } from "@/lib/use-catalog";

export default function StoreSettingsPage() {
  const { catalog, ready, refresh, error: catalogError } = useCatalog();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setWhatsappNumber(catalog.settings.whatsappNumber);
    setInstagramUrl(catalog.settings.instagramUrl);
  }, [catalog.settings.instagramUrl, catalog.settings.whatsappNumber]);

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = whatsappNumber.replace(/\D/g, "");
    if (number && !/^[1-9]\d{7,14}$/.test(number)) {
      setError("Use an international WhatsApp number with country code, digits only.");
      return;
    }
    if (instagramUrl) {
      try {
        const url = new URL(instagramUrl);
        if (url.protocol !== "https:" || url.hostname !== "instagram.com" && url.hostname !== "www.instagram.com") {
          throw new Error();
        }
      } catch {
        setError("Enter a valid https://www.instagram.com/ profile URL.");
        return;
      }
    }
    try {
      writeCatalog({ ...catalog, settings: { whatsappNumber: number, instagramUrl: instagramUrl.trim() } });
      refresh();
      setError("");
      setMessage("Store settings saved in this browser.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save store settings.");
    }
  }

  if (!ready) return <p className="empty-state">Loading store settings…</p>;
  if (catalogError) return <p className="form-error" role="alert">{catalogError} Restore a valid file in <a href="/admin/backup">Backup / Restore</a> before changing settings.</p>;
  return <>
    <div className="admin-page-heading"><div><p className="eyebrow">Shop contact details</p><h1>Store Settings</h1></div></div>
    <p className="local-data-note">These settings are browser-local and included in your JSON backup.</p>
    {message && <p className="form-success" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <form className="settings-form" onSubmit={saveSettings}>
      <label>WhatsApp number (country code and digits)<input inputMode="numeric" value={whatsappNumber} onChange={(event) => setWhatsappNumber(event.currentTarget.value)} placeholder="919876543210" /></label>
      <p className="field-note">Leave empty to let customers choose a WhatsApp recipient. Product enquiries include product name, ID, price, and URL.</p>
      <label>Instagram profile URL<input type="url" value={instagramUrl} onChange={(event) => setInstagramUrl(event.currentTarget.value)} placeholder="https://www.instagram.com/your-shop" /></label>
      <button className="button button-dark" type="submit">Save settings</button>
    </form>
  </>;
}
