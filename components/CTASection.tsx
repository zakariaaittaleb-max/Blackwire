"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";

// =========================================================================
// 🎛️ CTA SECTION CONFIGURATION PANEL
// Full-bleed background image covering the entire section.
// Centered Title, Subtitle & Pill Button in the website's aux color (#EFBF04).
// =========================================================================
const CTA_CONFIG = {
  TITLE: "Contactez Blackwire",
  DESCRIPTION:
    "Un projet d'automatisation, d'ERP ou d'infrastructure ? Échangeons dès aujourd'hui pour concevoir un système sur-mesure et adapté à vos opérations.",
  BUTTON: {
    LABEL: "Planifier un échange",
    HREF: "/contact",
    BG_COLOR: "#EFBF04", // Website's auxiliary / brand accent color
    TEXT_COLOR: "#000000",
    SHADOW: "0 0 35px rgba(239, 191, 4, 0.4)",
  },
  IMAGE: {
    SRC: "/images/cta-visual.webp",
    ALT: "CTA background visual",
  },
};

export default function CTASection() {
  return (
    <section className="relative w-full min-h-[520px] md:min-h-[640px] bg-black py-24 sm:py-32 md:py-36 px-4 sm:px-6 lg:px-8 border-t border-white/10 font-sans overflow-hidden flex items-center justify-center isolate">
      {/* 1. Entire Section Background Image (Full-bleed edge-to-edge) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <Image
          src={CTA_CONFIG.IMAGE.SRC}
          alt={CTA_CONFIG.IMAGE.ALT}
          fill
          sizes="100vw"
          className="object-cover object-center"
          loading="lazy"
        />
        {/* Balanced contrast overlay: keeps green hills & sky clearly visible while blending edges */}
        <div className="absolute inset-0 bg-black/35" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-transparent to-black/85" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40" />
      </div>

      {/* 2. Centered Content */}
      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center justify-center"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
            {CTA_CONFIG.TITLE}
          </h2>

          <p className="mt-5 sm:mt-6 text-sm sm:text-base md:text-lg text-white/90 font-normal leading-relaxed max-w-xl drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
            {CTA_CONFIG.DESCRIPTION}
          </p>

          <a
            href={CTA_CONFIG.BUTTON.HREF}
            className="mt-8 sm:mt-10 inline-flex items-center justify-center px-8 sm:px-10 py-3.5 sm:py-4 rounded-full font-semibold text-sm sm:text-base tracking-normal transition-all duration-300 hover:scale-105 hover:brightness-110 active:scale-[0.98]"
            style={{
              backgroundColor: CTA_CONFIG.BUTTON.BG_COLOR,
              color: CTA_CONFIG.BUTTON.TEXT_COLOR,
              boxShadow: CTA_CONFIG.BUTTON.SHADOW,
            }}
          >
            {CTA_CONFIG.BUTTON.LABEL}
          </a>
        </motion.div>
      </div>
    </section>
  );
}