"use client";

import React, { useRef, useMemo, useEffect } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

// =========================================================================
// 🎛️ MISSIONS SECTION MANUAL CONTROL PANEL
// Edit all texts, card contents, images, layout asymmetry, and styling here!
// =========================================================================
const MISSIONS_CONFIG = {
  // -----------------------------------------------------------------------
  // 1. BACKGROUND CONTROLS
  // -----------------------------------------------------------------------
  BACKGROUND: {
    // Top area overlapping the last frame:
    OVERLAP_TRANSPARENT: true,                       // 100% transparent so the last frame canvas shines through cleanly

    // Rest of the section (starts right after the last frame):
    // 👉 PASTE YOUR BACKGROUND IMAGE PATH HERE WHEN READY:
    REST_OF_SECTION_IMAGE_PATH: "",                  // e.g. "/images/your-background.jpg"
    REST_OF_SECTION_IMAGE_OPACITY: 0.85,             // Image opacity (0.0 to 1.0)
    REST_OF_SECTION_OVERLAY_COLOR: "",        // Color of overlay on background image
    REST_OF_SECTION_OVERLAY_OPACITY: 0.50,           // Darkness of overlay for card legibility
    FADE_IN_HEIGHT: "",                  // Smooth gradient fade from transparent to new bg
  },

  // -----------------------------------------------------------------------
  // 2. SECTION HEADER TYPOGRAPHY
  // -----------------------------------------------------------------------
  HEADER: {
    TAG: "",
    SHOW_TAG_DOT: false,
    TITLE: "Missions",
    SUBTITLE: "Trois situations, trois systèmes",
    TITLE_COLOR: "#FFFFFF",
    SUBTITLE_COLOR: "#D3D3D3",
    TAG_COLOR: "#FFFFFF",
  },

  // -----------------------------------------------------------------------
  // 🎯 SECTION START & SCROLL TRIGGER (Decide exactly when it shows up!)
  // -----------------------------------------------------------------------
  START_TRIGGER: {
    // 1. Vertical position offset (Controls when section appears over the last frame):
    // Accepts numbers (-100, -120, -145) OR strings ("-100vh", "-120vh", "-mt-[100vh]")
    // • -145 (or "-145vh"): starts immediately as the last frame reaches full-screen
    // • -120 (or "-120vh"): starts right as frame 70 scrubbing finishes
    // • -100 (or "-100vh"): standard, lands directly on top of the pinned last frame
    // ⚠️ NOTE: Numbers closer to 0 (like -70 or -50) push the section DOWN, making it appear
    // AFTER the previous section has already scrolled away!
    TOP_OFFSET_VH: 0,
    SECTION_TOP_OFFSET: "0vh", // Also supported if you prefer string or Tailwind format!

    // 2. Vertical space before header title appears (in vh):
    TOP_PADDING_VH: 12,  // Fine-tune header landing position
    // 3. Viewport scroll reveal trigger margin:
    // "0px" = reveals immediately as soon as edge enters screen
    // "-80px" = waits until scrolled further down
    REVEAL_VIEWPORT_MARGIN: "0px",

    // 4. Reveal animation speed and stagger between cards:
    REVEAL_DURATION: 0.75,
    STAGGER_DELAY: 0.15,
  },

  // -----------------------------------------------------------------------
  // 3. ASYMMETRIC EDITORIAL LAYOUT CONTROLS
  // -----------------------------------------------------------------------
  LAYOUT: {
    SECTION_TOP_OFFSET: "-100vh",                     // Also supported here for full backward compatibility!
    MAX_WIDTH: "max-w-[1480px]",                     // Container width constraint
    CARD_1_ROTATION: -0.4,                           // Subtle desktop editorial tilt in degrees
    CARD_2_ROTATION: 0.7,
    CARD_3_ROTATION: -0.3,
    CARD_2_OFFSET_Y_DESKTOP: "lg:mt-20",             // Stagger down Card 2 for editorial asymmetry
    CARD_3_OFFSET_Y_DESKTOP: "lg:mt-16",             // Stagger down Card 3
  },

  // -----------------------------------------------------------------------
  // 4. CARDS GLOBAL STYLING & HOVERS
  // -----------------------------------------------------------------------
  CARDS_STYLE: {
    SHOW_CATEGORY_DOT: true,                         // Toggle yellow accent dot beside category text
    BORDER_RADIUS: "24px",                           // Rounded corners
    BG_COLOR: "rgba(12, 12, 14, 0.78)",              // Semi-transparent deep card surface
    BORDER_COLOR: "rgba(255, 255, 255, 0.10)",       // Crisp subtle border
    BORDER_HOVER_COLOR: "rgba(239, 191, 4, 0.45)",   // Yellow highlight on hover
    ACCENT_COLOR: "#EFBF04",                         // Blackwire Yellow accent
    HOVER_Y_SHIFT: -8,                               // Upward shift on hover in pixels
    HOVER_IMAGE_SCALE: 1.05,                         // Image zoom factor on hover
    IMAGE_ASPECT_RATIO: "aspect-[16/10]",            // Aspect ratio for card images
    IMAGE_HEIGHT_DESKTOP: "h-56 md:h-64",            // Height of card visual slot
  },

  // -----------------------------------------------------------------------
  // 5. EDITORIAL CARDS DATA
  // Paste your video or image paths here! (e.g. "/videos/animation-01.mp4")
  // -----------------------------------------------------------------------
  CARDS: [
    {
      id: "card-1",
      category: "Distribution",
      videoPath: "/videos/animation-01.mp4", // Video for card-1
      imagePath: "",                         // Optional fallback image or poster
      imageAlt: "Système ERP Distribution Blackwire",
      headline: "Un seul système pour quatre métiers",
      problemLabel: "Le problème",
      problem:
        "Stock, ventes, comptabilité et suivi commercial vivaient dans quatre outils qui ne se parlaient pas. Chaque commande était ressaisie trois fois.",
      solutionLabel: "Ce qu’on a fait",
      solution:
        "Une plateforme ERP unique, avec reprise de l’historique et bascule par lots sur trois mois.",
      points: [
        "Fin de la triple saisie des commandes",
        "État du stock consultable en temps réel",
        "Traitement des commandes accéléré",
      ],
    },
    {
      id: "card-2",
      category: "Multisite",
      videoPath: "/videos/animation-02.mp4",                         // Replace with your video path when ready: e.g. "/videos/animation-02.mp4"
      imagePath: "",                         // Optional fallback image or poster
      imageAlt: "Infrastructure réseau multisite Blackwire",
      headline: "Relier des sites qui travaillaient chacun de leur côté",
      problemLabel: "Le problème",
      problem:
        "Chaque site avait son réseau, ses serveurs et ses sauvegardes — quand elles existaient. Aucune vue d’ensemble, aucun plan de reprise.",
      solutionLabel: "Ce qu’on a fait",
      solution:
        "Réarchitecture réseau, accès distants sécurisés et bascule d’une partie des ressources vers le cloud.",
      points: [
        "Disponibilité des systèmes stabilisée",
        "Accès cloisonnés par profil",
        "Sauvegardes testées, pas seulement planifiées",
      ],
    },
    {
      id: "card-3",
      category: "Industrie",
      videoPath: "/videos/animation-03.mp4",                         // Replace with your video path when ready: e.g. "/videos/animation-03.mp4"
      imagePath: "",                         // Optional fallback image or poster
      imageAlt: "Reporting industriel automatisé Blackwire",
      headline: "Supprimer la saisie manuelle du reporting",
      problemLabel: "Le problème",
      problem:
        "Le reporting de production reposait sur des relevés papier recopiés le soir dans un tableur. Deux jours de décalage, et des erreurs.",
      solutionLabel: "Ce qu’on a fait",
      solution:
        "Une application web connectée aux outils existants, avec collecte à la source et validations automatisées.",
      points: [
        "Reporting disponible le jour même",
        "Ressaisie supprimée",
        "Qualité des données nettement améliorée",
      ],
    },
  ],
};

// =========================================================================
// MEDIA PATH NORMALIZER & DETECTOR
// =========================================================================
function normalizeMediaPath(path?: string): string {
  if (!path || !path.trim() || path.toLowerCase().includes('upload')) return '';
  return path.trim().replace(/\\/g, '/').replace(/^\/public\//, '/');
}

function isVideoPath(path?: string): boolean {
  if (!path) return false;
  const lower = path.toLowerCase();
  return lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov');
}

// =========================================================================
// CARD MEDIA SLOT (Supports high-performance looping videos & images)
// =========================================================================
function CardMediaSlot({
  category,
  videoPath,
  imagePath,
  imageAlt,
}: {
  category: string;
  videoPath?: string;
  imagePath?: string;
  imageAlt: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  const rawVideo = normalizeMediaPath(videoPath);
  const rawImage = normalizeMediaPath(imagePath);

  // If user supplied a video via videoPath or gave a video file in imagePath
  const activeVideo = rawVideo || (isVideoPath(rawImage) ? rawImage : "");
  const activeImage = !activeVideo ? rawImage : "";

  // Guaranteed browser autoplay for muted ambient card videos
  useEffect(() => {
    if (activeVideo && videoRef.current) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Fallback if browser requires interaction
        });
      }
    }
  }, [activeVideo]);

  if (activeVideo) {
    return (
      <div className="relative w-full h-full min-h-[220px] overflow-hidden bg-black/60">
        <video
          ref={videoRef}
          src={activeVideo}
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
        />
        {/* Cinematic dark gradient overlays for card depth and text legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0E]/90 via-transparent to-black/30 pointer-events-none" />
      </div>
    );
  }

  if (activeImage) {
    return (
      <div className="relative w-full h-full min-h-[220px] overflow-hidden bg-black/40">
        <img
          src={activeImage}
          alt={imageAlt}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0E]/90 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

}



// =========================================================================
// MAIN MISSIONS SECTION COMPONENT
// =========================================================================
export default function MissionsSection() {
  const sectionRef = useRef<HTMLElement>(null);

  // Parallax tracking across scroll
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.001,
  });

  // Asymmetric vertical parallax rates per card
  const card1ParallaxY = useTransform(smoothProgress, [0, 1], [30, -30]);
  const card2ParallaxY = useTransform(smoothProgress, [0, 1], [60, -40]);
  const card3ParallaxY = useTransform(smoothProgress, [0, 1], [25, -25]);

  const cards = MISSIONS_CONFIG.CARDS;

  // Resolve manual section offset reliably regardless of format or property name used
  const { marginTop: sectionMarginTop, offsetVh } = useMemo(() => {
    const vh = Math.abs(MISSIONS_CONFIG.START_TRIGGER.TOP_OFFSET_VH);
    return { marginTop: `-${vh}vh`, offsetVh: vh };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="missions"
      style={{
        marginTop: sectionMarginTop,
        paddingTop: `${MISSIONS_CONFIG.START_TRIGGER.TOP_PADDING_VH}vh`,
      }}
      className="relative z-20 w-full min-h-screen pb-24 sm:pb-32 lg:pb-40 text-white overflow-hidden bg-[#000000]"
    >
      {/* =================================================================== */}
      {/* 1. BACKGROUND ARCHITECTURE                                         */}
      {/* - Top overlap area: 100% transparent directly revealing last frame  */}
      {/* - Rest of section: Background image anchored after the last frame   */}
      {/* =================================================================== */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
      </div>

      {/* =================================================================== */}
      {/* 2. MAIN EDITORIAL CONTENT CONTAINER                                 */}
      {/* =================================================================== */}
      <div
        className={`relative z-10 w-full mx-auto px-6 sm:px-10 lg:px-16 ${MISSIONS_CONFIG.LAYOUT.MAX_WIDTH}`}
      >
        {/* --- SECTION HEADER --- */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: MISSIONS_CONFIG.START_TRIGGER.REVEAL_VIEWPORT_MARGIN }}
          transition={{ duration: MISSIONS_CONFIG.START_TRIGGER.REVEAL_DURATION, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="max-w-3xl mb-16 sm:mb-20 lg:mb-28"
        >


          {/* Dominant Title */}
          <h2
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-[-0.04em] leading-[0.95] text-balance drop-shadow-[0_4px_30px_rgba(0,0,0,0.95)]"
            style={{ color: MISSIONS_CONFIG.HEADER.TITLE_COLOR }}
          >
            {MISSIONS_CONFIG.HEADER.TITLE}
          </h2>

          {/* Subtitle */}
          <p
            className="mt-4 sm:mt-6 text-xl sm:text-2xl md:text-3xl font-extrabold tracking-[-0.02em] leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]"
            style={{ color: MISSIONS_CONFIG.HEADER.SUBTITLE_COLOR }}
          >
            {MISSIONS_CONFIG.HEADER.SUBTITLE}
          </p>
        </motion.div>

        {/* --- ASYMMETRIC EDITORIAL GRID (3 Cards) --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start">
          {/* =============================================================== */}
          {/* CARD 1: Distribution (Wide prominent hero card)                 */}
          {/* =============================================================== */}
          <motion.div
            initial={{ opacity: 0, y: 45, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: MISSIONS_CONFIG.START_TRIGGER.REVEAL_VIEWPORT_MARGIN }}
            transition={{
              duration: MISSIONS_CONFIG.START_TRIGGER.REVEAL_DURATION,
              delay: MISSIONS_CONFIG.START_TRIGGER.STAGGER_DELAY * 1,
              ease: [0.21, 0.47, 0.32, 0.98],
            }}
            whileHover={{
              y: MISSIONS_CONFIG.CARDS_STYLE.HOVER_Y_SHIFT,
              transition: { duration: 0.25, ease: "easeOut" },
            }}
            className="group col-span-12 lg:col-span-7 flex flex-col overflow-hidden backdrop-blur-xl transition-all duration-300 shadow-[0_25px_60px_rgba(0,0,0,0.85)] hover:shadow-[0_30px_80px_rgba(239,191,4,0.12)] select-none cursor-default"
            style={{
              y: card1ParallaxY,
              rotate: MISSIONS_CONFIG.LAYOUT.CARD_1_ROTATION,
              borderRadius: MISSIONS_CONFIG.CARDS_STYLE.BORDER_RADIUS,
              backgroundColor: MISSIONS_CONFIG.CARDS_STYLE.BG_COLOR,
              border: `1px solid ${MISSIONS_CONFIG.CARDS_STYLE.BORDER_COLOR}`,
            }}
          >
            {/* Visual Slot */}
            <div className={`w-full ${MISSIONS_CONFIG.CARDS_STYLE.IMAGE_HEIGHT_DESKTOP}`}>
              <CardMediaSlot
                category={cards[0].category}
                videoPath={cards[0].videoPath}
                imagePath={cards[0].imagePath}
                imageAlt={cards[0].imageAlt}
              />
            </div>

            {/* Content Body */}
            <div className="p-7 sm:p-9 lg:p-11 flex flex-col justify-between flex-grow">
              <div>
                {/* Category Typography - Clean, No Box */}
                <div className="flex items-center gap-2 mb-4">
                  {MISSIONS_CONFIG.CARDS_STYLE.SHOW_CATEGORY_DOT && (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR,
                        boxShadow: `0 0 8px ${MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR}`,
                      }}
                    />
                  )}
                  <span
                    className="text-xs font-mono font-semibold tracking-[0.25em] uppercase"
                    style={{ color: MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR }}
                  >
                    {cards[0].category}
                  </span>
                </div>

                {/* Headline */}
                <h3 className="text-2xl sm:text-3xl lg:text-[32px] font-bold text-white tracking-[-0.03em] leading-snug group-hover:text-white transition-colors">
                  {cards[0].headline}
                </h3>

                {/* Le Problème */}
                <div className="mt-6 pt-6 border-t border-white/10">
                  <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-semibold">
                    <span className="w-1 h-1 rounded-full bg-zinc-500" />
                    {cards[0].problemLabel}
                  </div>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-zinc-300 font-normal">
                    {cards[0].problem}
                  </p>
                </div>

                {/* Ce qu'on a fait */}
                <div className="mt-5">
                  <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#EFBF04] font-semibold">
                    <span className="w-1 h-1 rounded-full bg-[#EFBF04]" />
                    {cards[0].solutionLabel}
                  </div>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-zinc-200 font-medium">
                    {cards[0].solution}
                  </p>
                </div>
              </div>

              {/* Bullet Points */}
              <div className="mt-8 pt-6 border-t border-white/10 space-y-2.5">
                {cards[0].points.map((pt, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EFBF04] mt-2 shrink-0 shadow-[0_0_6px_#EFBF04]" />
                    <span className="text-xs sm:text-[13.5px] text-zinc-300 font-normal leading-relaxed">
                      {pt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* =============================================================== */}
          {/* CARD 2: Multisite (Asymmetric staggered portrait card)          */}
          {/* =============================================================== */}
          <motion.div
            initial={{ opacity: 0, y: 55, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: MISSIONS_CONFIG.START_TRIGGER.REVEAL_VIEWPORT_MARGIN }}
            transition={{
              duration: MISSIONS_CONFIG.START_TRIGGER.REVEAL_DURATION,
              delay: MISSIONS_CONFIG.START_TRIGGER.STAGGER_DELAY * 2,
              ease: [0.21, 0.47, 0.32, 0.98],
            }}
            whileHover={{
              y: MISSIONS_CONFIG.CARDS_STYLE.HOVER_Y_SHIFT,
              transition: { duration: 0.25, ease: "easeOut" },
            }}
            className={`group col-span-12 lg:col-span-5 ${MISSIONS_CONFIG.LAYOUT.CARD_2_OFFSET_Y_DESKTOP} flex flex-col overflow-hidden backdrop-blur-xl transition-all duration-300 shadow-[0_25px_60px_rgba(0,0,0,0.85)] hover:shadow-[0_30px_80px_rgba(239,191,4,0.12)] select-none cursor-default`}
            style={{
              y: card2ParallaxY,
              rotate: MISSIONS_CONFIG.LAYOUT.CARD_2_ROTATION,
              borderRadius: MISSIONS_CONFIG.CARDS_STYLE.BORDER_RADIUS,
              backgroundColor: MISSIONS_CONFIG.CARDS_STYLE.BG_COLOR,
              border: `1px solid ${MISSIONS_CONFIG.CARDS_STYLE.BORDER_COLOR}`,
            }}
          >
            {/* Visual Slot */}
            <div className={`w-full ${MISSIONS_CONFIG.CARDS_STYLE.IMAGE_HEIGHT_DESKTOP}`}>
              <CardMediaSlot
                category={cards[1].category}
                videoPath={cards[1].videoPath}
                imagePath={cards[1].imagePath}
                imageAlt={cards[1].imageAlt}
              />
            </div>

            {/* Content Body */}
            <div className="p-7 sm:p-9 lg:p-10 flex flex-col justify-between flex-grow">
              <div>
                {/* Category Typography - Clean, No Box */}
                <div className="flex items-center gap-2 mb-4">
                  {MISSIONS_CONFIG.CARDS_STYLE.SHOW_CATEGORY_DOT && (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR,
                        boxShadow: `0 0 8px ${MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR}`,
                      }}
                    />
                  )}
                  <span
                    className="text-xs font-mono font-semibold tracking-[0.25em] uppercase"
                    style={{ color: MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR }}
                  >
                    {cards[1].category}
                  </span>
                </div>

                {/* Headline */}
                <h3 className="text-xl sm:text-2xl lg:text-[26px] font-bold text-white tracking-[-0.03em] leading-snug group-hover:text-white transition-colors">
                  {cards[1].headline}
                </h3>

                {/* Le Problème */}
                <div className="mt-6 pt-6 border-t border-white/10">
                  <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-semibold">
                    <span className="w-1 h-1 rounded-full bg-zinc-500" />
                    {cards[1].problemLabel}
                  </div>
                  <p className="text-sm sm:text-[14.5px] leading-relaxed text-zinc-300 font-normal">
                    {cards[1].problem}
                  </p>
                </div>

                {/* Ce qu'on a fait */}
                <div className="mt-5">
                  <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#EFBF04] font-semibold">
                    <span className="w-1 h-1 rounded-full bg-[#EFBF04]" />
                    {cards[1].solutionLabel}
                  </div>
                  <p className="text-sm sm:text-[14.5px] leading-relaxed text-zinc-200 font-medium">
                    {cards[1].solution}
                  </p>
                </div>
              </div>

              {/* Bullet Points */}
              <div className="mt-8 pt-6 border-t border-white/10 space-y-2.5">
                {cards[1].points.map((pt, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EFBF04] mt-2 shrink-0 shadow-[0_0_6px_#EFBF04]" />
                    <span className="text-xs sm:text-[13px] text-zinc-300 font-normal leading-relaxed">
                      {pt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* =============================================================== */}
          {/* CARD 3: Industrie (Asymmetric anchored horizontal spread)       */}
          {/* =============================================================== */}
          <motion.div
            initial={{ opacity: 0, y: 55, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: MISSIONS_CONFIG.START_TRIGGER.REVEAL_VIEWPORT_MARGIN }}
            transition={{
              duration: MISSIONS_CONFIG.START_TRIGGER.REVEAL_DURATION,
              delay: MISSIONS_CONFIG.START_TRIGGER.STAGGER_DELAY * 3,
              ease: [0.21, 0.47, 0.32, 0.98],
            }}
            whileHover={{
              y: MISSIONS_CONFIG.CARDS_STYLE.HOVER_Y_SHIFT,
              transition: { duration: 0.25, ease: "easeOut" },
            }}
            className={`group col-span-12 lg:col-span-10 lg:col-start-2 ${MISSIONS_CONFIG.LAYOUT.CARD_3_OFFSET_Y_DESKTOP} flex flex-col lg:flex-row overflow-hidden backdrop-blur-xl transition-all duration-300 shadow-[0_25px_60px_rgba(0,0,0,0.85)] hover:shadow-[0_30px_80px_rgba(239,191,4,0.12)] select-none cursor-default`}
            style={{
              y: card3ParallaxY,
              rotate: MISSIONS_CONFIG.LAYOUT.CARD_3_ROTATION,
              borderRadius: MISSIONS_CONFIG.CARDS_STYLE.BORDER_RADIUS,
              backgroundColor: MISSIONS_CONFIG.CARDS_STYLE.BG_COLOR,
              border: `1px solid ${MISSIONS_CONFIG.CARDS_STYLE.BORDER_COLOR}`,
            }}
          >
            {/* Visual Slot on Left on Desktop */}
            <div className="w-full lg:w-5/12 min-h-[260px] lg:min-h-full shrink-0 relative overflow-hidden flex flex-col">
              <CardMediaSlot
                category={cards[2].category}
                videoPath={cards[2].videoPath}
                imagePath={cards[2].imagePath}
                imageAlt={cards[2].imageAlt}
              />
            </div>

            {/* Content Body on Right on Desktop */}
            <div className="p-7 sm:p-9 lg:p-12 flex flex-col justify-between flex-grow">
              <div>
                {/* Category Typography - Clean, No Box */}
                <div className="flex items-center gap-2 mb-4">
                  {MISSIONS_CONFIG.CARDS_STYLE.SHOW_CATEGORY_DOT && (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR,
                        boxShadow: `0 0 8px ${MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR}`,
                      }}
                    />
                  )}
                  <span
                    className="text-xs font-mono font-semibold tracking-[0.25em] uppercase"
                    style={{ color: MISSIONS_CONFIG.CARDS_STYLE.ACCENT_COLOR }}
                  >
                    {cards[2].category}
                  </span>
                </div>

                {/* Headline */}
                <h3 className="text-2xl sm:text-3xl lg:text-[30px] font-bold text-white tracking-[-0.03em] leading-snug group-hover:text-white transition-colors">
                  {cards[2].headline}
                </h3>

                {/* Split grid for Problem & Solution on wider screens */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-white/10">
                  {/* Le Problème */}
                  <div>
                    <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-semibold">
                      <span className="w-1 h-1 rounded-full bg-zinc-500" />
                      {cards[2].problemLabel}
                    </div>
                    <p className="text-sm sm:text-[14.5px] leading-relaxed text-zinc-300 font-normal">
                      {cards[2].problem}
                    </p>
                  </div>

                  {/* Ce qu'on a fait */}
                  <div>
                    <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#EFBF04] font-semibold">
                      <span className="w-1 h-1 rounded-full bg-[#EFBF04]" />
                      {cards[2].solutionLabel}
                    </div>
                    <p className="text-sm sm:text-[14.5px] leading-relaxed text-zinc-200 font-medium">
                      {cards[2].solution}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bullet Points */}
              <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {cards[2].points.map((pt, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EFBF04] mt-2 shrink-0 shadow-[0_0_6px_#EFBF04]" />
                    <span className="text-xs sm:text-[13px] text-zinc-300 font-normal leading-relaxed">
                      {pt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
