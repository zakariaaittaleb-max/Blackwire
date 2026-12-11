"use client";

import { useEffect } from "react";
import { ANALYTICS_ENABLED, track } from "@/lib/analytics";

/**
 * Mesure, partout sur le site, les clics vers WhatsApp, le téléphone et l'e-mail :
 * un seul écouteur plutôt qu'un onClick sur chaque lien. Seul le canal est envoyé.
 */
export default function ContactClickTracker() {
  useEffect(() => {
    if (!ANALYTICS_ENABLED) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const method = href.includes("wa.me/") ? "whatsapp" : href.startsWith("tel:") ? "phone" : href.startsWith("mailto:") ? "email" : null;
      if (method) track("contact_click", { method, page: window.location.pathname });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
