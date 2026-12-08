"use client";

import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { scrollToSection } from "@/lib/scroll";
import { C } from "@/lib/theme";

const NAV = [
  { label: "Méthode", id: "methode" },
  { label: "Les 5 axes", id: "axes" },
  { label: "Accompagnement", id: "accompagnement" },
  { label: "Financement", id: "financement" },
  { label: "FAQ", id: "faq" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id: string) => {
    setOpen(false);
    scrollToSection(id);
  };

  return (
    <header
      className="fixed top-0 inset-x-0 z-50 transition-[background,border-color,backdrop-filter] duration-300"
      style={{
        background: scrolled || open ? "rgba(11,12,14,0.78)" : "transparent",
        backdropFilter: scrolled || open ? "blur(14px)" : "none",
        WebkitBackdropFilter: scrolled || open ? "blur(14px)" : "none",
        borderBottom: `1px solid ${scrolled ? "rgba(245,243,238,0.07)" : "transparent"}`,
        color: C.onNight,
      }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
        <Link href="/" aria-label="Blackwire, retour à l'accueil" className="py-1 hover:opacity-85 transition-opacity">
          <BrandLogo markClassName="w-8 h-8 sm:w-9 sm:h-9" textClassName="text-lg sm:text-xl" />
        </Link>

        <nav className="hidden lg:flex items-center gap-8" aria-label="Navigation principale">
          {NAV.map((item) => (
            <button key={item.id} type="button" onClick={() => go(item.id)} className="text-[14px] py-3 cursor-pointer transition-colors hover:text-white" style={{ color: C.onNightMuted }}>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/contact" className="hidden md:inline-block py-3 text-[14px] transition-colors hover:text-white" style={{ color: C.onNightMuted }}>
            Contact
          </Link>
          <Link
            href="/radar"
            className="hidden sm:inline-flex items-center gap-2 rounded-full text-[14px] font-semibold px-5 py-2.5 transition-all hover:brightness-105 active:scale-[0.98]"
            style={{ background: C.gold, color: "#000" }}
          >
            Faire mon Radar
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            className="lg:hidden w-11 h-11 -mr-1.5 rounded-full flex items-center justify-center cursor-pointer"
            style={{ border: "1px solid rgba(245,243,238,0.16)" }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden>
              {open ? <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /> : <path strokeLinecap="round" d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden"
            aria-label="Navigation mobile"
          >
            <div className="px-5 sm:px-8 pb-6 pt-2 flex flex-col gap-1">
              {NAV.map((item) => (
                <button key={item.id} type="button" onClick={() => go(item.id)} className="text-left py-3 text-[16px] cursor-pointer" style={{ borderBottom: "1px solid rgba(245,243,238,0.07)" }}>
                  {item.label}
                </button>
              ))}
              <Link href="/contact" className="py-3 text-[16px] min-h-12 flex items-center" onClick={() => setOpen(false)}>
                Contact
              </Link>
              <Link href="/radar" className="mt-3 text-center rounded-full font-semibold px-5 py-3.5" style={{ background: C.gold, color: "#000" }}>
                Faire mon Radar Digital
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
