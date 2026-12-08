"use client";

import React, { useRef, useEffect, useMemo } from "react";
import { motion, animate, useInView } from "framer-motion";
import Image from "next/image";

// =========================================================================
// 🎛️ FINANCEMENT SECTION CONFIGURATION PANEL
// Edit all texts, statistics, CTA, video path, and SVG mask here!
// =========================================================================
const FINANCEMENT_CONFIG = {
  BADGE: "● PROGRAMME MOWAKABA · MAROC PME",
  HEADLINE: {
    LINE_1: "Votre Projet est ",
    LINE_2: "Probablement Subventionnable.",
  },
  SUBTITLE:
    "Le programme MOWAKABA, piloté par Maroc PME, prend en charge une large part de vos projets : ERP, outils de gestion, plateformes web et facturation électronique. Conditions : être inscrit au registre du commerce, avoir au moins un an d’ancienneté et être à jour fiscalement. Nous montons le dossier technique avec vous.",
  STATS: [
    {
      target: 90,
      suffix: "%",
      label: "Prise en Charge TPE (max 40 000 MAD)",
    },
    {
      target: 80,
      suffix: "%",
      label: "Prise en Charge PME (max 150 000 MAD)",
    },
    {
      target: 11,
      suffix: " Mrds",
      label: "MAD Engagés par l'État (2024–2030)",
    },
    {
      target: 50,
      suffix: "K",
      label: "Entreprises Ciblées",
    },
    {
      target: 1,
      suffix: " An+",
      label: "Ancienneté Requise (RC & Fiscalité)",
    },
  ],
  QUOTE: "« L'État a engagé le budget. Ce sont les dossiers qui manquent. »",
  CTA: {
    LABEL: "Vérifier mon éligibilité →",
    HREF: "/contact",
  },

  // 🔤 Raw SVG paths for the 4 monogram quadrants (potrace coordinates):
  PATHS: {
    SHAPE_1: "M700 1731 c-56 -17 -117 -56 -165 -105 -99 -102 -179 -316 -192 -513 -6 -91 -6 -92 18 -98 13 -3 105 -4 204 -3 l180 3 0 359 c0 231 -4 360 -10 362 -5 1 -21 -1 -35 -5z",
    SHAPE_2: "M803 1734 c-8 -21 2 -699 11 -713 12 -18 487 -15 561 4 107 28 199 107 248 212 18 39 22 66 22 143 0 85 -3 101 -29 155 -54 109 -149 183 -265 205 -30 5 -164 10 -298 10 -214 0 -244 -2 -250 -16z",
    SHAPE_3: "M336 929 c-8 -40 -8 -782 0 -803 5 -14 33 -16 210 -16 l204 0 0 425 0 425 -204 0 -203 0 -7 -31z",
    SHAPE_4: "M853 953 c-18 -2 -37 -12 -42 -21 -5 -9 -8 -197 -7 -417 l1 -400 230 -3 c335 -4 400 11 495 115 176 193 154 508 -47 662 -76 59 -103 64 -363 66 -129 2 -250 1 -267 -2z",
  },

  // 🟡 Shape 3 (Down-Left quadrant) Solid Brand Color:
  SHAPE_3_COLOR: "#EFBF04",
};

// =========================================================================
// 1. SCROLL-TRIGGERED CHARACTER TYPEWRITER COMPONENT (Compositor Accelerated)
// =========================================================================
function Typewriter({
  text,
  className = "",
  delay = 0,
  speed = 0.015,
}: {
  text: string;
  className?: string;
  delay?: number;
  speed?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const wordsWithOffsets = useMemo(() => {
    const rawWords = text.split(" ");
    const result: Array<{ word: string; startIndex: number }> = [];
    let runningCount = 0;
    for (let i = 0; i < rawWords.length; i++) {
      const word = rawWords[i];
      result.push({ word, startIndex: runningCount });
      runningCount += word.length + 1;
    }
    return result;
  }, [text]);

  return (
    <span ref={ref} className={className}>
      {wordsWithOffsets.map(({ word, startIndex }, wIdx) => {
        const chars = word.split("");

        return (
          <span key={wIdx} className="inline-block whitespace-nowrap">
            {chars.map((char, cIdx) => {
              const charDelay = delay + (startIndex + cIdx) * speed;
              return (
                <span
                  key={cIdx}
                  style={{
                    opacity: isInView ? 1 : 0,
                    transition: `opacity 0.04s ease-out ${charDelay.toFixed(3)}s`,
                  }}
                >
                  {char}
                </span>
              );
            })}
            {wIdx < wordsWithOffsets.length - 1 && (
              <span
                style={{
                  opacity: isInView ? 1 : 0,
                  transition: `opacity 0.04s ease-out ${(delay + (startIndex + chars.length) * speed).toFixed(3)}s`,
                }}
              >
                {"\u00A0"}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

// =========================================================================
// 2. SCROLL-TRIGGERED ANIMATED COUNTER COMPONENT (Zero Re-render DOM Updates)
// =========================================================================
function AnimatedCounter({
  target,
  suffix = "",
  prefix = "",
  duration = 1.8,
}: {
  target: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  useEffect(() => {
    if (!isInView || !ref.current) return;

    const node = ref.current;
    const controls = animate(0, target, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        node.textContent = `${prefix}${Math.round(latest)}${suffix}`;
      },
    });

    return () => controls.stop();
  }, [isInView, target, duration, prefix, suffix]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}0{suffix}
    </span>
  );
}

// =========================================================================
// 3. MAIN FINANCEMENT SECTION COMPONENT
// =========================================================================
export default function FinancementSection() {
  const sectionRef = useRef<HTMLElement>(null);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.14,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        ease: [0.21, 0.47, 0.32, 0.98] as [number, number, number, number],
      },
    },
  };

  return (
    <section
      ref={sectionRef}
      id="financement"
      className="bg-black text-white py-8 md:py-24 px-6 md:px-12 lg:px-[120px] w-full overflow-hidden border-t border-white/10 font-sans"
    >
      <div className="w-full max-w-[1440px] mx-auto">
        {/* Main grid/flex: Two-column layout */}
        <div className="flex flex-col lg:flex-row gap-16 lg:gap-[160px] items-stretch">
          {/* ------------------------------------------------------------- */}
          {/* Left Column: Editorial & Animated Stats                       */}
          {/* ------------------------------------------------------------- */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="flex flex-col justify-center flex-1 max-w-2xl lg:max-w-none"
          >
            {/* Micro-Badge */}
            <motion.div variants={itemVariants} className="mb-4">
              <span className="text-[#EFBF04] text-xs font-semibold uppercase tracking-wider">
                {FINANCEMENT_CONFIG.BADGE}
              </span>
            </motion.div>

            {/* Headline (h2) */}
            <motion.div variants={itemVariants}>
              <h2 className="text-[clamp(1.5rem,4vw,3.5rem)] font-medium tracking-tight mb-6 leading-[1.1]">
                <Typewriter
                  text={FINANCEMENT_CONFIG.HEADLINE.LINE_1}
                  speed={0.02}
                  delay={0.1}
                />
                <br />
                <Typewriter
                  text={FINANCEMENT_CONFIG.HEADLINE.LINE_2}
                  className="font-bold italic text-[#EFBF04]"
                  speed={0.02}
                  delay={0.4}
                />
              </h2>
            </motion.div>

            {/* Subtitle Paragraph (Smooth Block Reveal - Zero 360-Node CPU Lag) */}
            <motion.div variants={itemVariants}>
              <p className="text-base md:text-lg text-white/50 font-light max-w-lg mb-12 leading-relaxed">
                {FINANCEMENT_CONFIG.SUBTITLE}
              </p>
            </motion.div>

            {/* Stats Grid & Animated Counters (Layout Reflow Contained) */}
            <motion.div
              variants={itemVariants}
              className="grid grid-cols-2 md:grid-cols-[max-content_max-content] gap-8 md:gap-x-16 lg:gap-x-24 mb-10"
            >
              {FINANCEMENT_CONFIG.STATS.map((stat, idx) => (
                <div key={idx} className="flex flex-col" style={{ contain: "layout" }}>
                  <span className="font-bold tracking-tight text-4xl md:text-5xl lg:text-[56px] text-white leading-none mb-1 md:mb-2 tabular-nums">
                    <AnimatedCounter target={stat.target} suffix={stat.suffix} />
                  </span>
                  <span className="text-[10px] md:text-xs text-white/40 uppercase tracking-wider">
                    {stat.label}
                  </span>
                </div>
              ))}
            </motion.div>

            {/* Closing Urgency & CTA */}
            <motion.div variants={itemVariants} className="flex flex-col items-start">
              <p className="text-sm text-white/70 italic mb-8 max-w-lg">
                {FINANCEMENT_CONFIG.QUOTE}
              </p>
              <a
                href={FINANCEMENT_CONFIG.CTA.HREF}
                className="inline-flex items-center px-8 py-3.5 rounded-full bg-[#EFBF04] text-black font-semibold text-sm hover:brightness-110 transition-all self-start"
              >
                {FINANCEMENT_CONFIG.CTA.LABEL}
              </a>
            </motion.div>
          </motion.div>

          {/* ------------------------------------------------------------- */}
          {/* Right Column: Logo-Masked Video (Big & Prominent)           */}
          {/* ------------------------------------------------------------- */}
          <div
            className="flex justify-center lg:justify-end items-center shrink-0 lg:w-1/2 select-none"
            onContextMenu={(e) => e.preventDefault()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{
                duration: 0.8,
                ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
              }}
              style={{
                willChange: "opacity, transform",
                transform: "translate3d(0, 0, 0)",
              }}
              className="relative w-full max-w-[540px] lg:max-w-none lg:w-[125%] aspect-square origin-center select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              <Image 
                src="/icon.svg" 
                alt="Blackwire Logo" 
                fill
                className="object-contain pointer-events-none select-none drop-shadow-2xl p-4" 
              />


            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
