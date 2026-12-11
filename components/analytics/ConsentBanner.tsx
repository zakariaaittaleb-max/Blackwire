"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ANALYTICS_ENABLED, OPEN_CONSENT_EVENT, readConsent, saveConsent, type ConsentChoice } from "@/lib/analytics";

/**
 * Bandeau de consentement à la mesure d'audience (loi 09-08, et RGPD pour les visiteurs de
 * l'UE). « Refuser » est aussi visible qu'« Accepter ». Rouvrable depuis le pied de page.
 */
export default function ConsentBanner() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ANALYTICS_ENABLED) return;
    // Léger délai : le bandeau n'entre pas en concurrence avec le premier affichage (LCP).
    const timer = window.setTimeout(() => {
      if (readConsent() === null) setOpen(true);
    }, 600);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
    };
  }, []);

  // Pas de bandeau dans l'espace admin : il n'y a rien à mesurer.
  if (!open || pathname?.startsWith("/admin")) return null;

  const choose = (c: ConsentChoice) => {
    saveConsent(c);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Mesure d'audience"
      className="fixed z-50 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-[420px] rounded-2xl p-5 text-[14px] leading-relaxed shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
      style={{ background: "#15161A", border: "1px solid rgba(255,255,255,0.12)", bottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <p className="text-white/85">
        Nous aimerions mesurer l&apos;audience du site (Google Analytics) pour l&apos;améliorer. Aucune publicité, aucune revente.{" "}
        <Link href="/politique-confidentialite" className="underline underline-offset-2 text-white">
          En savoir plus
        </Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => choose("denied")}
          className="min-h-11 rounded-full px-4 font-semibold text-white border border-white/25 hover:bg-white/10 transition-colors"
        >
          Refuser
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className="min-h-11 rounded-full px-4 font-semibold text-black bg-[#EFBF04] hover:brightness-105 transition"
        >
          Accepter
        </button>
      </div>
    </div>
  );
}

/** Lien pour revenir sur son choix (pied de page). */
export function ConsentSettingsLink({ className }: { className?: string }) {
  if (!ANALYTICS_ENABLED) return null;
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>
      Gérer les cookies
    </button>
  );
}
