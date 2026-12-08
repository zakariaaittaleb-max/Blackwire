"use client";

import React, { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useSpring, useMotionValue } from "framer-motion";
import Image from "next/image";

// =========================================================================
// 🎛️ PERSPECTIVES SECTION MANUAL CONTROL PANEL:
// Edit all texts, statistics, colors, frame scrubbing, and cursor reactions here!
// =========================================================================
const PERSPECTIVES_CONFIG = {
  // -----------------------------------------------------------------------
  // 1. SECTION TAG (Box removed, clean typography)
  // -----------------------------------------------------------------------
  TAG: {
    text: "Perspectives",
    showDot: true,            // Toggle the yellow accent dot (true / false)
    color: "#EFBF04",         // Tag text color
  },

  // -----------------------------------------------------------------------
  // 2. CORE THESIS (Dominant Statement)
  // -----------------------------------------------------------------------
  CORE_THESIS: {
    prefix: "Le retard n’est pas technique. ",
    highlight: "Il est organisationnel.",
    highlightColor: "#EFBF04",
  },

  // -----------------------------------------------------------------------
  // 3. STATISTIC 1 (Top Right)
  // -----------------------------------------------------------------------
  STAT_1: {
    number: "~10",
    unit: "%",
    numberColor: "#EFBF04",
    description: "des entreprises marocaines pilotent leur activité avec un ERP. Les autres jonglent entre tableurs et logiciels isolés.",
    descriptionColor: "#D4D4D8",
  },

  // -----------------------------------------------------------------------
  // 4. STATISTIC 2 (Bottom Left)
  // -----------------------------------------------------------------------
  STAT_2: {
    number: "31",
    unit: "%",
    numberColor: "#FFFFFF",
    descriptionPrefix: "seulement disposent d’un site web, alors que ",
    descriptionHighlight: "98 %",
    descriptionSuffix: " sont connectées. L’accès n’est plus le frein — l’usage l’est.",
    descriptionColor: "#D4D4D8",
  },

  // -----------------------------------------------------------------------
  // 5. STATISTIC 3 (Middle Right)
  // -----------------------------------------------------------------------
  STAT_3: {
    number: "43",
    unit: "%",
    numberColor: "#EFBF04",
    description: "peinent à recruter les compétences techniques dont elles ont besoin. D’où l’importance du transfert de compétences.",
    descriptionColor: "#D4D4D8",
  },

  // -----------------------------------------------------------------------
  // 6. FOOTNOTE / SOURCES (Bottom Right)
  // -----------------------------------------------------------------------
  FOOTNOTE: {
    text: "Sources : enquêtes sectorielles sur la digitalisation des entreprises marocaines, 2025-2026. Chiffres à mettre à jour lors de la publication.",
    color: "#71717A",
  },

  // -----------------------------------------------------------------------
  // 8. ASYMMETRIC TILTS & ROTATIONS (in degrees)
  // -----------------------------------------------------------------------
  ROTATIONS: {
    TAG: -1,
    THESIS: -0.8,
    STAT_1: 1.2,
    STAT_2: -1.5,
    STAT_3: 0.8,
  },

  // -----------------------------------------------------------------------
  // 9. CURSOR DYNAMIC REACTION CONTROLS
  // -----------------------------------------------------------------------
  CURSOR_REACTION: {
    ENABLED: true,            // Toggle cursor reaction on / off
    INTENSITY: 1.0,           // Master intensity multiplier
    SPRING_STIFFNESS: 650,    // High stiffness = instantaneous follow, zero lag (Try 400 - 900)
    SPRING_DAMPING: 38,       // Snappy settling without oscillating
    SPRING_MASS: 0.08,        // Ultralight mass = immediate, agile acceleration with no delay

    // Per-element parallax displacement in pixels [X, Y]:
    SHIFTS: {
      TAG: { x: 12, y: 10 },
      CORE_THESIS: { x: 28, y: 22 },
      STAT_1: { x: 36, y: 30 },
      STAT_2: { x: 32, y: 26 },
      STAT_3: { x: 38, y: 32 },
      FOOTNOTE: { x: 14, y: 12 },
    },

    // Dynamic 3D tilt & rotation reaction to cursor (in degrees)
    TILTS: {
      ENABLED: true,          // Adds subtle 3D tilt/rotation reacting to cursor direction
      CORE_THESIS: 1.8,       // Subtle twist when moving horizontally
      STAT_1: 2.2,
      STAT_2: -1.8,
      STAT_3: 2.4,
    },
  },
};

// =========================================================================

export default function PerspectivesSection() {
  const containerRef = useRef<HTMLDivElement>(null);

  // Track viewport dimensions
  const [dimensions, setDimensions] = useState({ width: 1440, height: 900 });

  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 1. Instantaneous Cursor Tracking with Ultralight Spring Physics
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = {
    stiffness: PERSPECTIVES_CONFIG.CURSOR_REACTION.SPRING_STIFFNESS,
    damping: PERSPECTIVES_CONFIG.CURSOR_REACTION.SPRING_DAMPING,
    mass: PERSPECTIVES_CONFIG.CURSOR_REACTION.SPRING_MASS,
  };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);

  // Global window pointer listener for immediate, zero-latency viewport tracking
  useEffect(() => {
    if (!PERSPECTIVES_CONFIG.CURSOR_REACTION.ENABLED) return;

    const handlePointerMove = (e: PointerEvent) => {
      // Direct viewport coordinates normalized to [-1, 1] relative to viewport center
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const x = (e.clientX / w) * 2 - 1;
      const y = (e.clientY / h) * 2 - 1;
      mouseX.set(x);
      mouseY.set(y);
    };

    const handlePointerLeave = () => {
      mouseX.set(0);
      mouseY.set(0);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [mouseX, mouseY]);

  // Dynamic Parallax Offsets per Element based on Config
  const cfg = PERSPECTIVES_CONFIG.CURSOR_REACTION;
  const intensity = cfg.INTENSITY;

  const tagCursorX = useTransform(smoothMouseX, [-1, 1], [-cfg.SHIFTS.TAG.x * intensity, cfg.SHIFTS.TAG.x * intensity]);
  const tagCursorY = useTransform(smoothMouseY, [-1, 1], [-cfg.SHIFTS.TAG.y * intensity, cfg.SHIFTS.TAG.y * intensity]);

  const thesisCursorX = useTransform(smoothMouseX, [-1, 1], [-cfg.SHIFTS.CORE_THESIS.x * intensity, cfg.SHIFTS.CORE_THESIS.x * intensity]);
  const thesisCursorY = useTransform(smoothMouseY, [-1, 1], [-cfg.SHIFTS.CORE_THESIS.y * intensity, cfg.SHIFTS.CORE_THESIS.y * intensity]);
  const thesisCursorRotate = useTransform(smoothMouseX, [-1, 1], [-cfg.TILTS.CORE_THESIS * intensity, cfg.TILTS.CORE_THESIS * intensity]);

  const stat1CursorX = useTransform(smoothMouseX, [-1, 1], [-cfg.SHIFTS.STAT_1.x * intensity, cfg.SHIFTS.STAT_1.x * intensity]);
  const stat1CursorY = useTransform(smoothMouseY, [-1, 1], [-cfg.SHIFTS.STAT_1.y * intensity, cfg.SHIFTS.STAT_1.y * intensity]);
  const stat1CursorRotate = useTransform(smoothMouseX, [-1, 1], [-cfg.TILTS.STAT_1 * intensity, cfg.TILTS.STAT_1 * intensity]);

  const stat2CursorX = useTransform(smoothMouseX, [-1, 1], [-cfg.SHIFTS.STAT_2.x * intensity, cfg.SHIFTS.STAT_2.x * intensity]);
  const stat2CursorY = useTransform(smoothMouseY, [-1, 1], [-cfg.SHIFTS.STAT_2.y * intensity, cfg.SHIFTS.STAT_2.y * intensity]);
  const stat2CursorRotate = useTransform(smoothMouseX, [-1, 1], [-cfg.TILTS.STAT_2 * intensity, cfg.TILTS.STAT_2 * intensity]);

  const stat3CursorX = useTransform(smoothMouseX, [-1, 1], [-cfg.SHIFTS.STAT_3.x * intensity, cfg.SHIFTS.STAT_3.x * intensity]);
  const stat3CursorY = useTransform(smoothMouseY, [-1, 1], [-cfg.SHIFTS.STAT_3.y * intensity, cfg.SHIFTS.STAT_3.y * intensity]);
  const stat3CursorRotate = useTransform(smoothMouseX, [-1, 1], [-cfg.TILTS.STAT_3 * intensity, cfg.TILTS.STAT_3 * intensity]);

  const footnoteCursorX = useTransform(smoothMouseX, [-1, 1], [-cfg.SHIFTS.FOOTNOTE.x * intensity, cfg.SHIFTS.FOOTNOTE.x * intensity]);
  const footnoteCursorY = useTransform(smoothMouseY, [-1, 1], [-cfg.SHIFTS.FOOTNOTE.y * intensity, cfg.SHIFTS.FOOTNOTE.y * intensity]);

  // 2. Scroll Progress Tracking across 350vh track
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    restDelta: 0.001,
  });

  // Calculate Initial 9:16 Portrait Card Dimensions
  const isMobile = dimensions.width < 768;
  const initialCardWidth = isMobile
    ? Math.min(Math.max(220, dimensions.width * 0.58), 280)
    : Math.min(Math.max(260, dimensions.width * 0.20), 320);
  const initialCardHeight = initialCardWidth * (16 / 9);

  // Card Expansion
  const cardWidth = useTransform(smoothProgress, [0.28, 0.82], [initialCardWidth, dimensions.width]);
  const cardHeight = useTransform(smoothProgress, [0.28, 0.82], [initialCardHeight, dimensions.height]);
  const cardBorderRadius = useTransform(smoothProgress, [0.28, 0.75], [24, 0]);
  const cardBorderOpacity = useTransform(smoothProgress, [0.28, 0.65], [1, 0]);

  // Staggered Scroll Exits
  const tagOpacity = useTransform(smoothProgress, [0.15, 0.38], [1, 0]);
  const tagScrollY = useTransform(smoothProgress, [0.15, 0.38], [0, -50]);

  const thesisOpacity = useTransform(smoothProgress, [0.18, 0.45], [1, 0]);
  const thesisScrollX = useTransform(smoothProgress, [0.18, 0.45], [0, -90]);
  const thesisRotate = useTransform(
    smoothProgress,
    [0.18, 0.45],
    [PERSPECTIVES_CONFIG.ROTATIONS.THESIS, PERSPECTIVES_CONFIG.ROTATIONS.THESIS - 3.2]
  );

  const stat1Opacity = useTransform(smoothProgress, [0.22, 0.50], [1, 0]);
  const stat1ScrollX = useTransform(smoothProgress, [0.22, 0.50], [0, 80]);
  const stat1ScrollY = useTransform(smoothProgress, [0.22, 0.50], [0, -40]);
  const stat1Rotate = useTransform(
    smoothProgress,
    [0.22, 0.50],
    [PERSPECTIVES_CONFIG.ROTATIONS.STAT_1, PERSPECTIVES_CONFIG.ROTATIONS.STAT_1 + 2.8]
  );

  const stat2Opacity = useTransform(smoothProgress, [0.25, 0.55], [1, 0]);
  const stat2ScrollX = useTransform(smoothProgress, [0.25, 0.55], [0, -80]);
  const stat2ScrollY = useTransform(smoothProgress, [0.25, 0.55], [0, 50]);
  const stat2Rotate = useTransform(
    smoothProgress,
    [0.25, 0.55],
    [PERSPECTIVES_CONFIG.ROTATIONS.STAT_2, PERSPECTIVES_CONFIG.ROTATIONS.STAT_2 - 3.5]
  );

  const stat3Opacity = useTransform(smoothProgress, [0.28, 0.58], [1, 0]);
  const stat3ScrollX = useTransform(smoothProgress, [0.28, 0.58], [0, 80]);
  const stat3ScrollY = useTransform(smoothProgress, [0.28, 0.58], [0, 60]);
  const stat3Rotate = useTransform(
    smoothProgress,
    [0.28, 0.58],
    [PERSPECTIVES_CONFIG.ROTATIONS.STAT_3, PERSPECTIVES_CONFIG.ROTATIONS.STAT_3 + 2.7]
  );

  const footnoteOpacity = useTransform(smoothProgress, [0.18, 0.40], [1, 0]);
  const footnoteScrollY = useTransform(smoothProgress, [0.18, 0.40], [0, 35]);

  const vignetteOpacity = useTransform(smoothProgress, [0.65, 0.85], [0.45, 0]);

  // Combine Scroll Exit and Cursor Dynamic Parallax
  const tagFinalX = tagCursorX;
  const tagFinalY = useTransform([tagScrollY, tagCursorY], ([sy, cy]) => (sy as number) + (cy as number));

  const thesisFinalX = useTransform([thesisScrollX, thesisCursorX], ([sx, cx]) => (sx as number) + (cx as number));
  const thesisFinalY = thesisCursorY;
  const thesisFinalRotate = useTransform(
    [thesisRotate, thesisCursorRotate],
    ([sr, cr]) => (sr as number) + (cfg.TILTS.ENABLED ? (cr as number) : 0)
  );

  const stat1FinalX = useTransform([stat1ScrollX, stat1CursorX], ([sx, cx]) => (sx as number) + (cx as number));
  const stat1FinalY = useTransform([stat1ScrollY, stat1CursorY], ([sy, cy]) => (sy as number) + (cy as number));
  const stat1FinalRotate = useTransform(
    [stat1Rotate, stat1CursorRotate],
    ([sr, cr]) => (sr as number) + (cfg.TILTS.ENABLED ? (cr as number) : 0)
  );

  const stat2FinalX = useTransform([stat2ScrollX, stat2CursorX], ([sx, cx]) => (sx as number) + (cx as number));
  const stat2FinalY = useTransform([stat2ScrollY, stat2CursorY], ([sy, cy]) => (sy as number) + (cy as number));
  const stat2FinalRotate = useTransform(
    [stat2Rotate, stat2CursorRotate],
    ([sr, cr]) => (sr as number) + (cfg.TILTS.ENABLED ? (cr as number) : 0)
  );

  const stat3FinalX = useTransform([stat3ScrollX, stat3CursorX], ([sx, cx]) => (sx as number) + (cx as number));
  const stat3FinalY = useTransform([stat3ScrollY, stat3CursorY], ([sy, cy]) => (sy as number) + (cy as number));
  const stat3FinalRotate = useTransform(
    [stat3Rotate, stat3CursorRotate],
    ([sr, cr]) => (sr as number) + (cfg.TILTS.ENABLED ? (cr as number) : 0)
  );

  const footnoteFinalX = footnoteCursorX;
  const footnoteFinalY = useTransform([footnoteScrollY, footnoteCursorY], ([sy, cy]) => (sy as number) + (cy as number));

  // Video now autoplays normally (no scroll scrubbing)

  return (
    <section
      ref={containerRef}
      id="perspectives"
      className="relative w-full h-[200vh] bg-[#000000] text-white cursor-default"
    >
      {/* Sticky Viewport Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center bg-[#000000]">

        {/* =================================================================== */}
        {/* 1. CENTRAL MULTI-FRAME CANVAS VISUAL                                */}
        {/* =================================================================== */}
        <motion.div
          style={{
            width: cardWidth,
            height: cardHeight,
            borderRadius: cardBorderRadius,
          }}
          className="relative overflow-hidden z-10 select-none shadow-[0_25px_80px_rgba(0,0,0,0.95)]"
        >
          <motion.div
            style={{
              borderRadius: cardBorderRadius,
              opacity: cardBorderOpacity,
            }}
            className="absolute inset-0 z-20 pointer-events-none border border-white/20 shadow-[inset_0_0_20px_rgba(239,191,4,0.15)]"
          />

          <Image
            src="/images/perspectives-visual.webp"
            alt="Blackwire Perspectives"
            fill
            sizes="(max-width: 768px) 100vw, 90vw"
            unoptimized={true}
            priority={false}
            className="object-cover block select-none pointer-events-none"
          />

          <motion.div
            style={{ opacity: vignetteOpacity }}
            className="absolute inset-0 z-10 pointer-events-none bg-radial from-transparent via-transparent to-black/60"
          />
        </motion.div>

        {/* =================================================================== */}
        {/* 2. EDITORIAL TYPOGRAPHY WITH DYNAMIC CURSOR PARALLAX                */}
        {/* =================================================================== */}
        <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-6 sm:p-10 md:p-14 lg:p-18 max-w-[1720px] mx-auto">

          {/* --- TOP CLUSTER --- */}
          <div className="w-full flex items-start justify-between">
            {/* Section Tag */}
            <motion.div
              style={{
                opacity: tagOpacity,
                x: tagFinalX,
                y: tagFinalY,
                rotate: PERSPECTIVES_CONFIG.ROTATIONS.TAG,
              }}
              className="flex items-center gap-2 select-none pointer-events-auto"
            >
              {PERSPECTIVES_CONFIG.TAG.showDot && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#EFBF04] shadow-[0_0_8px_#EFBF04]" />
              )}
              <span
                className="text-xs sm:text-[13px] font-mono font-semibold tracking-[0.25em] uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
                style={{ color: PERSPECTIVES_CONFIG.TAG.color }}
              >
                {PERSPECTIVES_CONFIG.TAG.text}
              </span>
            </motion.div>

            {/* Stat 1: ~10% ERP Adoption */}
            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.15 }}
              style={{
                opacity: stat1Opacity,
                x: stat1FinalX,
                y: stat1FinalY,
                rotate: stat1FinalRotate,
              }}
              className="flex flex-col items-start text-left max-w-[240px] sm:max-w-[280px] lg:max-w-[310px] pl-4 select-none pointer-events-auto"
            >
              <div className="flex items-baseline gap-1">
                <span
                  className="text-4xl sm:text-5xl md:text-6xl lg:text-[70px] font-bold tracking-[-0.04em] leading-none drop-shadow-[0_2px_24px_rgba(239,191,4,0.35)] font-sans"
                  style={{ color: PERSPECTIVES_CONFIG.STAT_1.numberColor }}
                >
                  {PERSPECTIVES_CONFIG.STAT_1.number}
                </span>
                <span
                  className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight opacity-90"
                  style={{ color: PERSPECTIVES_CONFIG.STAT_1.numberColor }}
                >
                  {PERSPECTIVES_CONFIG.STAT_1.unit}
                </span>
              </div>
              <p
                className="mt-2.5 text-xs sm:text-[13px] lg:text-sm leading-relaxed font-normal tracking-[-0.01em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                style={{ color: PERSPECTIVES_CONFIG.STAT_1.descriptionColor }}
              >
                {PERSPECTIVES_CONFIG.STAT_1.description}
              </p>
            </motion.div>
          </div>

          {/* --- MIDDLE CLUSTER --- */}
          <div className="w-full flex items-center justify-between my-auto">
            {/* Core Thesis */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.15 }}
              style={{
                opacity: thesisOpacity,
                x: thesisFinalX,
                y: thesisFinalY,
                rotate: thesisFinalRotate,
              }}
              className="max-w-[280px] sm:max-w-[360px] md:max-w-[420px] lg:max-w-[480px] text-left select-none pointer-events-auto"
            >
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[46px] xl:text-[52px] font-bold text-white tracking-[-0.035em] leading-[1.08] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
                {PERSPECTIVES_CONFIG.CORE_THESIS.prefix}
                <span
                  className="font-extrabold italic"
                  style={{ color: PERSPECTIVES_CONFIG.CORE_THESIS.highlightColor }}
                >
                  {PERSPECTIVES_CONFIG.CORE_THESIS.highlight}
                </span>
              </h2>
            </motion.div>

            <div className="hidden lg:block w-[320px] pointer-events-none" />

            {/* Stat 3: 43% Technical Talent Gap */}
            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.15 }}
              style={{
                opacity: stat3Opacity,
                x: stat3FinalX,
                y: stat3FinalY,
                rotate: stat3FinalRotate,
              }}
              className="flex flex-col items-start text-left max-w-[240px] sm:max-w-[280px] lg:max-w-[320px] pl-4 select-none pointer-events-auto"
            >
              <div className="flex items-baseline gap-1">
                <span
                  className="text-4xl sm:text-5xl md:text-6xl lg:text-[70px] font-bold tracking-[-0.04em] leading-none drop-shadow-[0_2px_24px_rgba(239,191,4,0.35)] font-sans"
                  style={{ color: PERSPECTIVES_CONFIG.STAT_3.numberColor }}
                >
                  {PERSPECTIVES_CONFIG.STAT_3.number}
                </span>
                <span
                  className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight opacity-90"
                  style={{ color: PERSPECTIVES_CONFIG.STAT_3.numberColor }}
                >
                  {PERSPECTIVES_CONFIG.STAT_3.unit}
                </span>
              </div>
              <p
                className="mt-2.5 text-xs sm:text-[13px] lg:text-sm leading-relaxed font-normal tracking-[-0.01em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                style={{ color: PERSPECTIVES_CONFIG.STAT_3.descriptionColor }}
              >
                {PERSPECTIVES_CONFIG.STAT_3.description}
              </p>
            </motion.div>
          </div>

          {/* --- BOTTOM CLUSTER --- */}
          <div className="w-full flex flex-col sm:flex-row items-end sm:items-center justify-between gap-6">
            {/* Stat 2: 31% Web Presence */}
            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.15 }}
              style={{
                opacity: stat2Opacity,
                x: stat2FinalX,
                y: stat2FinalY,
                rotate: stat2FinalRotate,
              }}
              className="flex flex-col items-start text-left max-w-[240px] sm:max-w-[300px] lg:max-w-[340px] select-none pointer-events-auto"
            >
              <div className="flex items-baseline gap-1">
                <span
                  className="text-4xl sm:text-5xl md:text-6xl lg:text-[70px] font-bold tracking-[-0.04em] leading-none drop-shadow-[0_2px_20px_rgba(255,255,255,0.25)] font-sans"
                  style={{ color: PERSPECTIVES_CONFIG.STAT_2.numberColor }}
                >
                  {PERSPECTIVES_CONFIG.STAT_2.number}
                </span>
                <span className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#EFBF04] tracking-tight">
                  {PERSPECTIVES_CONFIG.STAT_2.unit}
                </span>
              </div>
              <p
                className="mt-2.5 text-xs sm:text-[13px] lg:text-sm leading-relaxed font-normal tracking-[-0.01em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                style={{ color: PERSPECTIVES_CONFIG.STAT_2.descriptionColor }}
              >
                {PERSPECTIVES_CONFIG.STAT_2.descriptionPrefix}
                <strong className="text-white font-semibold">
                  {PERSPECTIVES_CONFIG.STAT_2.descriptionHighlight}
                </strong>
                {PERSPECTIVES_CONFIG.STAT_2.descriptionSuffix}
              </p>
            </motion.div>

            {/* Footnote / Source */}
            <motion.div
              style={{
                opacity: footnoteOpacity,
                x: footnoteFinalX,
                y: footnoteFinalY,
              }}
              className="max-w-md sm:max-w-lg text-right sm:text-right select-none pointer-events-auto"
            >
              <p
                className="text-[10px] sm:text-[11px] tracking-wider uppercase font-mono leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
                style={{ color: PERSPECTIVES_CONFIG.FOOTNOTE.color }}
              >
                {PERSPECTIVES_CONFIG.FOOTNOTE.text}
              </p>
            </motion.div>
          </div>

        </div>

      </div>
    </section>
  );
}
