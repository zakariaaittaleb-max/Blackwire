"use client";

import React from "react";
import Link from "next/link";
import { scrollToSection } from "@/lib/scroll";
import { company, whatsappUrl } from "@/config/company";
import { ConsentSettingsLink } from "@/components/analytics/ConsentBanner";

// =========================================================================
// 🏛️ SITE FOOTER MAIN COMPONENT
// =========================================================================
export default function SiteFooter() {
  const navLinks = [
    { label: "Méthode", id: "methode" },
    { label: "Les 5 axes", id: "axes" },
    { label: "Accompagnement", id: "accompagnement" },
    { label: "Financement", id: "financement" },
    { label: "FAQ", id: "faq" },
  ];



  return (
    <footer className="w-full bg-[#0B0C0E] text-white relative z-20 overflow-hidden select-none border-t border-white/10 transform-gpu isolate">
      {/* Main Inner Container */}
      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-14">
        {/* 2. Upper Grid & Content */}
        <div className="py-16 sm:py-20 lg:py-28">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-16 items-start">

            {/* Column 1: Closing Manifesto Headline */}
            <div className="md:col-span-2 lg:col-span-5 space-y-6">
              {/* Engineering Systems label without border */}
              <div className="inline-flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#EFBF04]" />
                <span className="text-[12px] font-mono tracking-[0.16em] uppercase text-white/60">
                  Radar Digital · Audit · IA
                </span>
              </div>

              {/* Manifesto */}
              <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-normal leading-[1.28] tracking-[-0.025em] text-white text-balance max-w-md">
                {/* Une ligne ne coupe jamais une des trois phrases. */}
                {company.slogan.split(/(?<=\.)\s+/).map((phrase, i) => (
                  <React.Fragment key={phrase}>
                    {i > 0 && " "}
                    <span className="whitespace-nowrap">{phrase}</span>
                  </React.Fragment>
                ))}
              </h2>

              <p className="text-sm text-neutral-400 font-light leading-relaxed max-w-sm">
                Diagnostic de maturité digitale, automatisation, intégration de l’IA et formation à l’intelligence hybride, pour les organisations du Maroc et d’Afrique.
              </p>
            </div>

            {/* Column 2: Internal Navigation Links */}
            <div className="lg:col-span-2 space-y-4">
              <span className="text-[12px] font-mono tracking-[0.2em] text-neutral-400 uppercase block mb-3">
                Navigation
              </span>
              <ul className="space-y-1">
                {navLinks.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-colors duration-200 cursor-pointer bg-transparent border-0 p-0 text-left min-h-11"
                    >
                      <span className="w-1 h-1 rounded-full bg-[#EFBF04] opacity-0 group-hover:opacity-100 transition-opacity duration-200 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Direct Contact Details */}
            <div className="lg:col-span-3 space-y-4">
              <span className="text-[12px] font-mono tracking-[0.2em] text-neutral-400 uppercase block mb-3">
                Contact
              </span>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/radar"
                    className="group inline-flex items-center min-h-11 gap-2 text-[14px] text-white hover:text-[#EFBF04] transition-all duration-200 hover:translate-x-1.5 font-medium"
                  >
                    <span>Faire mon Radar Digital</span>
                    <span className="transition-transform duration-200 group-hover:translate-x-1 text-[#EFBF04]">→</span>
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:${company.email}`}
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#EFBF04] transition-colors" />
                    <span>{company.email}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${company.phone.e164}`}
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5 font-mono text-[13px]"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#EFBF04] transition-colors" />
                    <span>{company.phone.display}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={whatsappUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#25D366] transition-colors" />
                    <span>WhatsApp</span>
                  </a>
                </li>
                <li className="pt-3">
                  <span className="text-[14px] text-neutral-400 font-light block">
                    {company.legal.city} · RDV {company.presence.summary}
                  </span>
                </li>
              </ul>
            </div>

            {/* Column 4: Compliance Links */}
            <div className="lg:col-span-2 space-y-4">
              <span className="text-[12px] font-mono tracking-[0.2em] text-neutral-400 uppercase block mb-3">
                Légal
              </span>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/a-propos"
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#EFBF04] transition-colors" />
                    <span>À propos</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/guides"
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#EFBF04] transition-colors" />
                    <span>Guides</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/mentions-legales"
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#EFBF04] transition-colors" />
                    <span>Mentions légales</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/politique-confidentialite"
                    className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/40 group-hover:bg-[#EFBF04] transition-colors" />
                    <span>Confidentialité</span>
                  </Link>
                </li>
                <li>
                  <ConsentSettingsLink className="group flex items-center min-h-11 gap-2 text-[14px] text-neutral-400 hover:text-white transition-all duration-200 hover:translate-x-1.5 bg-transparent border-0 p-0 cursor-pointer" />
                </li>
              </ul>
            </div>

          </div>
        </div>

        {/* 3. Monumental Brand Row */}
        <div className="border-t border-white/[0.08] pt-10 sm:pt-14 md:pt-16 pb-10 sm:pb-14 md:pb-16">
          <div className="flex items-center gap-4 sm:gap-6 md:gap-8 w-full">

            {/* Circular geometric brand mark accented in Blackwire's yellow (#EFBF04) */}
            <div className="shrink-0">
              <div className="w-14 h-14 sm:w-18 sm:h-18 md:w-22 md:h-22 lg:w-24 lg:h-24 rounded-full border border-white/15 bg-neutral-950 flex items-center justify-center p-3.5 sm:p-4 md:p-4.5 shadow-[0_0_40px_rgba(239,191,4,0.12)] relative group hover:border-[#EFBF04]/60 transition-colors duration-300">
                <svg
                  viewBox="0 0 192 192"
                  className="w-full h-full"
                  fill="none"
                >
                  <g transform="translate(0,192) scale(0.1,-0.1)" stroke="none">
                    {/* Quadrant 2 (top right) */}
                    <path
                      fill="#FFFFFF"
                      className="group-hover:fill-white transition-colors"
                      d="M803 1734 c-8 -21 2 -699 11 -713 12 -18 487 -15 561 4 107 28 199 107 248 212 18 39 22 66 22 143 0 85 -3 101 -29 155 -54 109 -149 183 -265 205 -30 5 -164 10 -298 10 -214 0 -244 -2 -250 -16z"
                    />
                    {/* Quadrant 1 (top left) */}
                    <path
                      fill="#FFFFFF"
                      className="group-hover:fill-white transition-colors"
                      d="M700 1731 c-56 -17 -117 -56 -165 -105 -99 -102 -179 -316 -192 -513 -6 -91 -6 -92 18 -98 13 -3 105 -4 204 -3 l180 3 0 359 c0 231 -4 360 -10 362 -5 1 -21 -1 -35 -5z"
                    />
                    {/* Quadrant 3 (bottom left) - Solid Blackwire Yellow #EFBF04 */}
                    <path
                      fill="#EFBF04"
                      d="M336 929 c-8 -40 -8 -782 0 -803 5 -14 33 -16 210 -16 l204 0 0 425 0 425 -204 0 -203 0 -7 -31z"
                    />
                    {/* Quadrant 4 (bottom right) */}
                    <path
                      fill="#FFFFFF"
                      className="group-hover:fill-white transition-colors"
                      d="M853 953 c-18 -2 -37 -12 -42 -21 -5 -9 -8 -197 -7 -417 l1 -400 230 -3 c335 -4 400 11 495 115 176 193 154 508 -47 662 -76 59 -103 64 -363 66 -129 2 -250 1 -267 -2z"
                    />
                  </g>
                </svg>
              </div>
            </div>

            {/* Monolithic 'Blackwire' typographic wordmark - Pure CSS Flex, zero SVG text layout lag */}
            <div className="flex-1 min-w-0 flex items-center justify-between text-white font-black text-[clamp(2.2rem,8.2vw,7.8rem)] leading-none select-none tracking-tight">
              {"BLACKWIRE".split("").map((char, i) => (
                <span key={i} className="inline-block">
                  {char}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Bottom Legal & Compliance Line */}
        <div className="border-t border-white/[0.08] py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs text-neutral-500 font-mono tracking-tight">
            {/* Copyright */}
            <div>
              <span>© 2026 Blackwire. Tous droits réservés.</span>
            </div>

            {/* Secondary links */}
            <div className="flex items-center gap-2 text-[12px]">
              <Link href="/mentions-legales" className="inline-flex items-center min-h-11 px-2 hover:text-white transition-colors">
                Mentions légales
              </Link>
              <span className="text-neutral-700">·</span>
              <Link href="/politique-confidentialite" className="inline-flex items-center min-h-11 px-2 hover:text-white transition-colors">
                Confidentialité
              </Link>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
