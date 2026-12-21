"use client";

import { useState } from "react";

export default function ProductShare({
  name,
  url,
  whatsappUrl,
}: {
  name: string;
  url: string;
  whatsappUrl: string;
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function copyUrl() {
    setError("");
    setMessage("");
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Product link copied.");
    } catch {
      setError("Could not copy the link. Copy it from your browser address bar.");
    }
  }

  async function shareUrl() {
    setError("");
    setMessage("");
    try {
      if (navigator.share) {
        await navigator.share({ title: name, text: `View ${name}`, url });
        setMessage("Product shared.");
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Sharing is unavailable here, so the product link was copied.");
    } catch (reason) {
      if (reason instanceof Error && reason.name === "AbortError") return;
      setError("Could not share the product link.");
    }
  }

  return (
    <div className="product-share">
      <button className="button button-light" type="button" onClick={copyUrl}>
        Copy product link
      </button>
      <button className="button button-light" type="button" onClick={shareUrl}>
        Share product
      </button>
      <a className="button button-light" href={whatsappUrl} target="_blank" rel="noreferrer">
        Share on WhatsApp
      </a>
      {message && <span className="share-feedback" role="status">{message}</span>}
      {error && <span className="share-feedback form-error" role="alert">{error}</span>}
    </div>
  );
}
