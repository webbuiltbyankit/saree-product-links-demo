"use client";

import { useCallback, useEffect, useState } from "react";
import {
  catalogEventName,
  createInitialCatalog,
  readCatalog,
  type CatalogState,
} from "@/lib/catalog";

export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogState>(createInitialCatalog);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(() => {
    try {
      setCatalog(readCatalog());
      setError("");
      setReady(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read the saved catalogue.");
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(catalogEventName, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(catalogEventName, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return { catalog, ready, error, refresh };
}
