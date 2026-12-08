"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { motion, useMotionValue, useSpring, useMotionTemplate } from "framer-motion";
import dynamic from "next/dynamic";
import Header from "./Header";
import Hero from "./Hero";
import ClientLogos from "./ClientLogos";

const HeroModel = dynamic<{ modelPath?: string; className?: string }>(
  () => import("./HeroModel"),
  {
    ssr: false,
    loading: () => <div className="w-full h-full" />,
  }
);

// =========================================================================
// 🎛️ HOVER REVEAL CIRCLE CONTROLS:
// =========================================================================
const REVEAL_CONFIG = {
  RADIUS_PX: 200,        // Size/radius of the revealed circle in pixels (e.g. 140, 200, 280)
  MAX_OPACITY: 0.8,      // Revealed image brightness: 0.2 (subtle) to 1.0 (fully vivid)
  FEATHER_START: "50%",  // Where the edge starts fading
  FEATHER_MID: "75%",    // Midpoint of edge fade
  // Cursor follow physics:
  SPRING_STIFFNESS: 300, // Higher = faster/tighter follow, lower = smoother lag
  SPRING_DAMPING: 28,    // Higher = no bounce, lower = springier
  SPRING_MASS: 0.3,      // Lower = lighter, higher = heavier inertia
};
// =========================================================================

export default function HeroReveal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const hasEnteredRef = useRef(false);

  // 1. Raw cursor coordinates - instantaneous updates with zero delay
  const mouseX = useMotionValue(-500);
  const mouseY = useMotionValue(-500);

  // 2. Framer Motion spring physics
  const springConfig = {
    damping: REVEAL_CONFIG.SPRING_DAMPING,
    stiffness: REVEAL_CONFIG.SPRING_STIFFNESS,
    mass: REVEAL_CONFIG.SPRING_MASS,
  };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // 3. Dynamic radial gradient mask using motion template
  const maskImage = useMotionTemplate`radial-gradient(circle ${REVEAL_CONFIG.RADIUS_PX}px at ${smoothX}px ${smoothY}px, black 0%, black ${REVEAL_CONFIG.FEATHER_START}, rgba(0, 0, 0, 0.5) ${REVEAL_CONFIG.FEATHER_MID}, transparent 100%)`;

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (!hasEnteredRef.current) {
      mouseX.jump(x);
      mouseY.jump(y);
      smoothX.jump(x);
      smoothY.jump(y);
      hasEnteredRef.current = true;
    } else {
      mouseX.set(x);
      mouseY.set(y);
    }

    if (!isHovered) {
      setIsHovered(true);
    }
  }, [mouseX, mouseY, smoothX, smoothY, isHovered]);

  const handleMouseEnter = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    mouseX.jump(x);
    mouseY.jump(y);
    smoothX.jump(x);
    smoothY.jump(y);
    hasEnteredRef.current = true;
    setIsHovered(true);
  }, [mouseX, mouseY, smoothX, smoothY]);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
    hasEnteredRef.current = false;
  }, []);

  useEffect(() => {
    const handleDocMouseLeave = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        setIsHovered(false);
        hasEnteredRef.current = false;
      }
    };

    const handleWindowBlur = () => {
      setIsHovered(false);
      hasEnteredRef.current = false;
    };

    document.addEventListener("mouseleave", handleDocMouseLeave);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("mouseleave", handleDocMouseLeave);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-screen flex flex-col justify-between overflow-hidden bg-black select-none"
    >
      {/* 1. Base image (BG_IMAGE_1) background layer */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <Image
          src="/images/BG_IMAGE_1.webp"
          alt="Blackwire Base Image"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center w-full h-full opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/80 pointer-events-none" />
      </div>

      {/* 2. Framer Motion smooth circle reveal layer */}
      <motion.div
        className="absolute inset-0 z-10 pointer-events-none overflow-hidden"
        style={{
          maskImage,
          WebkitMaskImage: maskImage,
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: isHovered ? REVEAL_CONFIG.MAX_OPACITY : 0 }}
        transition={{ duration: 0.3 }}
        aria-hidden="true"
      >
        <Image
          src="/images/BG_IMAGE_2.webp"
          alt="Blackwire Reveal Image"
          fill
          loading="lazy"
          sizes="100vw"
          className="object-cover object-center w-full h-full"
        />
      </motion.div>

      {/* 3. 3D Hands Model: Spanning the entire hero section, centered at z-index 1000 */}
      <div
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 1000 }}
      >
        <HeroModel modelPath="/models/hero-model.glb" />
      </div>

      {/* 4. Interactive UI Content */}
      <div className="relative flex flex-col justify-between min-h-screen w-full pointer-events-auto">
        <div className="relative" style={{ zIndex: 1050 }}>
          <Header />
        </div>
        <main className="flex-1 flex flex-col items-center justify-center">
          <Hero />
        </main>
        {/* Clients who trusted us - Brought ABOVE the 3D model (z-index: 1050) */}
        <div className="relative pointer-events-auto" style={{ zIndex: 1050 }}>
          <ClientLogos />
        </div>
      </div>
    </div>
  );
}
