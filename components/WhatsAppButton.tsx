"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { whatsappUrl } from "@/config/company";

/**
 * Bouton WhatsApp flottant. Masqué sur /admin (espace interne) et sur /radar : pendant le questionnaire,
 * la priorité est de terminer le diagnostic, et les résultats ont leur propre lien.
 * Sur mobile, il n'apparaît qu'après le premier écran pour ne pas masquer le texte d'accroche.
 */
export default function WhatsAppButton() {
  const pathname = usePathname();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => setShown(window.innerWidth >= 1024 || window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  if (pathname?.startsWith("/radar") || pathname?.startsWith("/admin")) return null;
  return (
    <a
      href={whatsappUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Écrire à Blackwire sur WhatsApp"
      tabIndex={shown ? undefined : -1}
      aria-hidden={shown ? undefined : true}
      className={`fixed z-40 right-4 sm:right-6 w-14 h-14 rounded-full flex items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition-[transform,opacity] duration-300 hover:scale-105 active:scale-95 ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}
      style={{ background: "#25D366", bottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
    >
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="#fff" aria-hidden>
        <path d="M16.04 3C9.4 3 4 8.36 4 14.97c0 2.11.56 4.18 1.62 6L4 29l8.24-2.15a12.1 12.1 0 005.8 1.47h.01c6.63 0 12.04-5.36 12.04-11.97C30.09 8.36 24.68 3 16.04 3zm0 21.9h-.01a10 10 0 01-5.1-1.39l-.37-.22-4.89 1.27 1.3-4.75-.24-.39a9.88 9.88 0 01-1.53-5.28c0-5.5 4.5-9.97 10.04-9.97 2.68 0 5.2 1.04 7.1 2.92a9.86 9.86 0 012.94 7.06c0 5.5-4.5 9.97-10.04 9.97zm5.5-7.46c-.3-.15-1.78-.87-2.06-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.96 1.17-.18.2-.35.22-.65.07-.3-.15-1.27-.46-2.42-1.47-.9-.79-1.5-1.77-1.68-2.07-.18-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.1 4.48.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.78-.72 2.03-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35z" />
      </svg>
    </a>
  );
}
