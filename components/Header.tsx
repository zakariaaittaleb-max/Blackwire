"use client";

import React, { useState } from "react";
import Link from "next/link";
import { scrollToSection } from "@/lib/scroll";

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: "Perspectives", id: "perspectives" },
    { label: "Missions", id: "missions" },
    { label: "Expertises", id: "expertises" },
    { label: "Financement", id: "financement" },
  ];

  const handleScrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    scrollToSection(id);
  };


  const handleLogoClick = (e: React.MouseEvent) => {
    if (typeof window !== "undefined" && window.location.pathname === "/") {
      e.preventDefault();
      setMobileMenuOpen(false);
      const lenis = (window as any).lenis;
      if (lenis) {
        lenis.scrollTo(0, {
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  return (
    <header className="w-full bg-transparent border-0 relative z-50">
      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-14 py-6 sm:py-8 flex items-center justify-between">
        {/* Left cluster: Logo + Left Navigation items */}
        <div className="flex items-center gap-8 lg:gap-11">
          <Link
            href="/"
            onClick={handleLogoClick}
            className="text-white font-bold text-lg sm:text-xl tracking-[-0.03em] hover:opacity-90 transition-opacity select-none"
          >
            Blackwire
          </Link>

          <nav className="hidden md:flex items-center gap-7 lg:gap-9">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleScrollToSection(item.id)}
                className="text-[14px] text-[#D4D4D8] hover:text-white font-normal transition-colors duration-200 tracking-[-0.01em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] cursor-pointer bg-transparent border-0 p-0"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Right actions: FAQ, Contact */}
        <div className="hidden md:flex items-center gap-6 lg:gap-8">
          <button
            type="button"
            onClick={() => handleScrollToSection("faq")}
            className="text-[14px] text-[#D4D4D8] hover:text-white font-normal transition-colors duration-200 tracking-[-0.01em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] cursor-pointer bg-transparent border-0 p-0"
          >
            FAQ
          </button>
          <Link
            href="/contact"
            className="text-[14px] font-medium text-white px-4 py-1.5 rounded-full border border-neutral-700/80 hover:border-neutral-500 hover:bg-white/5 transition-all duration-200 tracking-[-0.01em]"
          >
            Contact
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 -mr-2 text-neutral-400 hover:text-white transition-colors"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-black/95 backdrop-blur-xl border-b border-neutral-800 px-6 py-6 transition-all animate-in fade-in slide-in-from-top-2 duration-200">
          <nav className="flex flex-col gap-4">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleScrollToSection(item.id)}
                className="text-left text-base text-neutral-300 hover:text-white py-1 transition-colors bg-transparent border-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="h-px bg-neutral-800 my-2" />
            <button
              type="button"
              onClick={() => handleScrollToSection("faq")}
              className="text-left text-base text-neutral-300 hover:text-white py-1 transition-colors bg-transparent border-0 cursor-pointer"
            >
              FAQ
            </button>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="text-center text-sm font-semibold text-black bg-[#EFBF04] py-3 rounded-full hover:brightness-105 transition-all mt-2 block"
            >
              Contact
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
