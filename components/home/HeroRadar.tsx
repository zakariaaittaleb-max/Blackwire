"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { C, ease } from "@/lib/theme";
import { RadarCta, SecondaryLink } from "./ui";

// Le radar 3D est purement décoratif : chargé côté client, après le texte.
const Radar3D = dynamic(() => import("./Radar3D"), { ssr: false, loading: () => <div className="w-full aspect-square" /> });

const LOGOS = [
  { src: "/logos/white/bmci-icon.png", alt: "BMCI Groupe BNP Paribas", w: 120, h: 38, cls: "h-7 sm:h-8" },
  { src: "/logos/white/jumia.png", alt: "Jumia", w: 140, h: 25, cls: "h-5 sm:h-6" },
  { src: "/logos/white/lavazza.png", alt: "Lavazza", w: 130, h: 32, cls: "h-6 sm:h-7" },
  { src: "/logos/white/cafe-asta.png", alt: "Café ASTA", w: 110, h: 40, cls: "h-7 sm:h-8" },
];

export default function HeroRadar() {
  return (
    <section className="relative overflow-hidden" style={{ background: C.night, color: C.onNight }}>
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(50% 55% at 72% 42%, rgba(239,191,4,0.10), transparent 70%)" }} />
      <div className="absolute inset-x-0 bottom-0 h-40 pointer-events-none" style={{ background: `linear-gradient(to bottom, transparent, ${C.night})` }} />

      {/*
        Ordre mobile : accroche, radar, bouton, puis l'explication (lue en défilant).
        Sur grand écran, placement explicite : texte à gauche, radar à droite.
      */}
      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-24 sm:pt-36 lg:pt-40 pb-12 sm:pb-14 grid lg:grid-cols-[1.08fr_1fr] lg:gap-x-6 lg:content-center">
        <motion.div className="order-1 lg:col-start-1 lg:row-start-1" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }}>
          <p className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium" style={{ background: "rgba(239,191,4,0.1)", color: C.gold, border: "1px solid rgba(239,191,4,0.25)" }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: C.gold }} />
            Radar Digital Blackwire · gratuit, 5 minutes
          </p>
          <h1 className="mt-5 sm:mt-6 text-[36px] sm:text-[56px] lg:text-[64px] font-bold tracking-[-0.04em] leading-[1.03] text-balance">
            Mesurez votre maturité digitale.{" "}
            <span style={{ color: C.gold }}>Passez au plan d&apos;action.</span>
          </h1>
        </motion.div>

        <div className="order-2 lg:col-start-2 lg:row-start-1 lg:row-span-4 lg:self-center relative w-full max-w-[min(300px,38svh)] sm:max-w-[460px] lg:max-w-[560px] mx-auto lg:mr-0 mt-2 sm:mt-8 lg:mt-0">
          <Radar3D />
        </div>

        <motion.div className="order-3 lg:col-start-1 lg:row-start-3 mt-2 sm:mt-8 lg:mt-9 flex flex-wrap items-center gap-3" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease }}>
          <RadarCta size="lg" />
          <span className="hidden lg:inline-flex">
            <SecondaryLink href="/#methode">Voir comment ça marche</SecondaryLink>
          </span>
        </motion.div>

        <motion.div className="order-4 lg:col-start-1 lg:row-start-2" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.05, ease }}>
          <p className="mt-10 lg:mt-6 text-[17px] sm:text-[18px] leading-relaxed max-w-xl" style={{ color: C.onNightMuted }}>
            Le Radar Digital évalue votre organisation sur 5 axes (digitalisation, infrastructure et ERP, données, automatisation et IA, compétences de l&apos;équipe) et cartographie votre situation en chiffres. Un consultant vous rappelle sous 48&nbsp;h pour la transformer en plan concret, en visio ou en présentiel partout au Maroc.
          </p>
          <div className="mt-6 lg:hidden">
            <SecondaryLink href="/#methode">Voir comment ça marche</SecondaryLink>
          </div>
        </motion.div>

        <p className="order-5 lg:col-start-1 lg:row-start-4 mt-6 text-[13px]" style={{ color: "rgba(245,243,238,0.45)" }}>
          Fondé sur l&apos;EU Digital Maturity Assessment, DAMA-DMBOK, DigComp 2.2, Eurostat DII et les normes ISO/IEC 11801 et 27001
        </p>
      </div>

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pb-14 sm:pb-16">
        <p className="text-[12.5px] text-center mb-6" style={{ color: "rgba(245,243,238,0.45)" }}>
          Ils nous ont confié leurs systèmes
        </p>
        <ul className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6 sm:gap-x-16">
          {LOGOS.map((l) => (
            <li key={l.alt} className="opacity-70 hover:opacity-100 transition-opacity">
              <Image src={l.src} alt={l.alt} width={l.w} height={l.h} className={`${l.cls} w-auto object-contain`} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
