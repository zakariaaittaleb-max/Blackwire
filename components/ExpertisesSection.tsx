"use client";

import React, { useRef, useMemo } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useInView,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";
import Image from "next/image";


// =========================================================================
// 🎛️ EXPERTISES SECTION MANUAL CONTROL PANEL
// Edit all texts, folder images, and styling here!
// =========================================================================
const EXPERTISES_CONFIG = {
  // -----------------------------------------------------------------------
  // 1. BACKGROUND & COLORS
  // -----------------------------------------------------------------------
  BACKGROUND: {
    TRANSITION_COLOR_START: "#000000",
    TRANSITION_COLOR_END: "#f6efd4",
    TEXT_COLOR_DARK: "#000000",
  },

  // -----------------------------------------------------------------------
  // 2. HEADER & INTRODUCTION TYPOGRAPHY
  // -----------------------------------------------------------------------
  HEADER: {
    TAG: "Expertises",
    TITLE: "Quatre métiers, une seule logique",
    INTRO:
      "On ne remplace pas un outil pour le plaisir de le remplacer. On part de ce qui coince dans vos opérations, puis on choisit la brique technique qui le règle.",
  },

  // -----------------------------------------------------------------------
  // 3. FOLDERS DATA
  // -----------------------------------------------------------------------
  FOLDERS: [
    {
      id: "folder-01",
      numeral: "01",
      tabLabel: "ERP",
      title: "Développement ERP",
      imagePath: "I'll upload the path",
      description:
        "Centraliser stocks, comptabilité, ventes, achats et RH sur un système unique, conforme aux obligations fiscales marocaines.",
      points: [
        "Gestion de stock et traçabilité temps réel",
        "Comptabilité et facturation conforme DGI",
        "CRM et cycle de vente complet",
        "Paie et administration RH",
      ],
      fallbackGradient:
        "radial-gradient(ellipse at 20% 20%, #facc15 0%, #efbf04 50%, #5c4300 100%)",
      accentColor: "#facc15",
    },
    {
      id: "folder-02",
      numeral: "02",
      tabLabel: "Web",
      title: "Solutions web",
      imagePath: "I'll upload the path",
      description:
        "Les outils que votre métier réclame et qu’aucun logiciel du marché ne couvre exactement.",
      points: [
        "Applications et portails métiers",
        "Architecture et consolidation des données",
        "Automatisation des tâches répétitives",
        "Intégration IA dans les processus existants",
      ],
      fallbackGradient:
        "radial-gradient(ellipse at 80% 20%, #22c55e 0%, #15803d 40%, #14532d 85%)",
      accentColor: "#4ade80",
    },
    {
      id: "folder-03",
      numeral: "03",
      tabLabel: "Infrastructure",
      title: "Infrastructure",
      imagePath: "I'll upload the path",
      description:
        "Un socle qui tient la charge, résiste aux incidents et se reprend vite quand quelque chose casse.",
      points: [
        "Dimensionnement serveurs et postes",
        "Réseaux multisites et accès distants",
        "Cloud, hybride et sauvegarde",
        "Plan de reprise et continuité d’activité",
      ],
      fallbackGradient:
        "radial-gradient(ellipse at 20% 80%, #0ea5e9 0%, #0369a1 45%, #082f49 90%)",
      accentColor: "#38bdf8",
    },
    {
      id: "folder-04",
      numeral: "04",
      tabLabel: "Conseil",
      title: "Formation et conseil",
      imagePath: "I'll upload the path",
      description:
        "Un outil que personne ne maîtrise ne sert à rien. On transfère les compétences avant de partir.",
      points: [
        "Audit du système d’information",
        "Feuille de route et arbitrages techniques",
        "Formation des équipes aux outils déployés",
        "Accompagnement au changement",
      ],
      fallbackGradient:
        "radial-gradient(ellipse at 80% 80%, #8a8275 0%, #5c5549 45%, #332e27 90%)",
      accentColor: "#b5aaa1",
    },
  ],
};


// =========================================================================
// ⚡ HARDWARE-ACCELERATED GPU CSS ANIMATIONS (Compositor Thread Execution)
// Eliminates main-thread JavaScript requestAnimationFrame thrashing
// Pauses automatically when off-screen to guarantee 0 initial load lag
// =========================================================================


// =========================================================================
// 1. FOLDER 01: ERP MOTION GRAPHIC (Optimized with Compositor Transforms)
// =========================================================================
const ErpMotionGraphic = React.memo(function ErpMotionGraphic({
  isInView,
}: {
  isInView: boolean;
}) {
  const playState = isInView ? "running" : "paused";

  return (
    <div className="relative w-full h-full flex items-center justify-center pointer-events-none select-none">
      {/* Outer Rotating Dashed Ring (Div Wrapper GPU Composite) */}
      <div
        className="absolute inset-0 flex items-center justify-center will-change-transform pointer-events-none"
        style={{
          animation: "bwGpuSpin 36s linear infinite",
          animationPlayState: playState,
          transformOrigin: "center center",
        }}
      >
        <svg viewBox="0 0 500 500" className="w-[125%] sm:w-full h-auto" fill="none">
          <circle
            cx="250"
            cy="250"
            r="140"
            stroke="#1a1400"
            strokeOpacity="0.6"
            strokeWidth="1.5"
            strokeDasharray="12 10 4 10"
          />
        </svg>
      </div>

      {/* Counter-rotating Middle Ring (Div Wrapper GPU Composite) */}
      <div
        className="absolute inset-0 flex items-center justify-center will-change-transform pointer-events-none"
        style={{
          animation: "bwGpuSpinRev 24s linear infinite",
          animationPlayState: playState,
          transformOrigin: "center center",
        }}
      >
        <svg viewBox="0 0 500 500" className="w-[125%] sm:w-full h-auto" fill="none">
          <circle
            cx="250"
            cy="250"
            r="110"
            stroke="#2a1b00"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
        </svg>
      </div>

      {/* Main Base Hub SVG with Native Gradients (No CPU Blur Filters) */}
      <svg
        viewBox="0 0 500 500"
        className="w-[125%] sm:w-full h-auto max-h-[125%]"
        fill="none"
      >
        <defs>
          <linearGradient id="erpGradOpt" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#efbf04" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#facc15" stopOpacity="0.25" />
          </linearGradient>
          <radialGradient id="erpHaloGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#efbf04" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#efbf04" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#efbf04" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Orbit Track */}
        <circle
          cx="250"
          cy="250"
          r="165"
          stroke="#1a1400"
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />

        {/* Radial Ambient Core Glow (Zero Raster Cost) */}
        <circle cx="250" cy="250" r="95" fill="url(#erpHaloGlow)" />

        {/* Interconnection Bus Lines to 4 Modules with CSS Dash Animation */}
        <g
          stroke="#1a1400"
          strokeWidth="2"
          strokeOpacity="0.65"
          strokeDasharray="6 4"
          style={{
            animation: "bwGpuDash 2s linear infinite",
            animationPlayState: playState,
          }}
        >
          <line x1="250" y1="250" x2="250" y2="90" />
          <line x1="250" y1="250" x2="410" y2="250" />
          <line x1="250" y1="250" x2="250" y2="410" />
          <line x1="250" y1="250" x2="90" y2="250" />
        </g>

        {/* Pulsing Central Core */}
        <circle
          cx="250"
          cy="250"
          r="52"
          fill="url(#erpGradOpt)"
          stroke="#1a1400"
          strokeWidth="2"
        />
        <circle
          cx="250"
          cy="250"
          r="26"
          fill="#1a1400"
          stroke="#2a1b00"
          strokeWidth="1.5"
        />
        {/* Monolith Icon */}
        <g stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round">
          <line x1="242" y1="244" x2="258" y2="244" />
          <line x1="242" y1="250" x2="258" y2="250" />
          <line x1="242" y1="256" x2="258" y2="256" />
        </g>

        {/* 4 Satellite Module Nodes */}
        {/* 1. Stocks */}
        <g transform="translate(250, 90)">
          <circle r="22" fill="#1a1400" stroke="#2a1b00" strokeWidth="1.5" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fill="#efbf04"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="0.1em"
          >
            STOCK
          </text>
        </g>

        {/* 2. Ventes */}
        <g transform="translate(410, 250)">
          <circle r="22" fill="#1a1400" stroke="#2a1b00" strokeWidth="1.5" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fill="#efbf04"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="0.1em"
          >
            VENTES
          </text>
        </g>

        {/* 3. Compta */}
        <g transform="translate(250, 410)">
          <circle r="22" fill="#1a1400" stroke="#2a1b00" strokeWidth="1.5" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fill="#efbf04"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="0.1em"
          >
            COMPTA
          </text>
        </g>

        {/* 4. RH */}
        <g transform="translate(90, 250)">
          <circle r="22" fill="#1a1400" stroke="#2a1b00" strokeWidth="1.5" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fill="#efbf04"
            fontSize="8"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="0.1em"
          >
            RH
          </text>
        </g>
      </svg>
    </div>
  );
});

// =========================================================================
// 2. FOLDER 02: SOLUTIONS WEB MOTION GRAPHIC (Optimized GPU Portal)
// =========================================================================
const WebSolutionsMotionGraphic = React.memo(function WebSolutionsMotionGraphic({
  isInView,
}: {
  isInView: boolean;
}) {
  const playState = isInView ? "running" : "paused";

  return (
    <div className="relative w-full h-full flex items-center justify-center pointer-events-none select-none">
      {/* Floating Web Application Window in GPU-Accelerated Div Wrapper */}
      <div
        className="absolute inset-0 flex items-center justify-center will-change-transform pointer-events-none"
        style={{
          animation: "bwGpuFloat 6s ease-in-out infinite",
          animationPlayState: playState,
          transformOrigin: "center center",
        }}
      >
        <svg viewBox="0 0 500 500" className="w-[125%] sm:w-full h-auto" fill="none">
          <defs>
            <radialGradient id="webHaloGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#4ade80" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#166534" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft Backdrop Halo */}
          <rect x="90" y="90" width="340" height="250" rx="24" fill="url(#webHaloGlow)" />

          {/* Main Browser Window Frame */}
          <rect
            x="110"
            y="110"
            width="300"
            height="210"
            rx="16"
            fill="#14532d"
            fillOpacity="0.88"
            stroke="#4ade80"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />

          {/* Window Header */}
          <line
            x1="110"
            y1="145"
            x2="410"
            y2="145"
            stroke="#4ade80"
            strokeWidth="1"
            strokeOpacity="0.25"
          />
          <circle cx="130" cy="128" r="4" fill="#4ade80" fillOpacity="0.8" />
          <circle cx="144" cy="128" r="4" fill="#4ade80" fillOpacity="0.5" />
          <circle cx="158" cy="128" r="4" fill="#4ade80" fillOpacity="0.3" />
          <rect
            x="180"
            y="121"
            width="170"
            height="14"
            rx="7"
            fill="#15803d"
            fillOpacity="0.6"
          />

          {/* App UI Modules */}
          <rect
            x="130"
            y="165"
            width="115"
            height="65"
            rx="8"
            fill="#166534"
            fillOpacity="0.45"
            stroke="#4ade80"
            strokeWidth="1"
            strokeOpacity="0.3"
          />
          <rect x="260" y="165" width="130" height="30" rx="6" fill="#15803d" fillOpacity="0.5" />
          <rect x="260" y="205" width="90" height="25" rx="6" fill="#15803d" fillOpacity="0.4" />
          <rect
            x="130"
            y="245"
            width="260"
            height="55"
            rx="8"
            fill="#15803d"
            fillOpacity="0.3"
            stroke="#4ade80"
            strokeWidth="1"
            strokeOpacity="0.2"
          />

          {/* Live Progress Indicator */}
          <rect x="142" y="262" width="65" height="8" rx="4" fill="#4ade80" fillOpacity="0.85" />
          <rect x="142" y="278" width="105" height="8" rx="4" fill="#86efac" fillOpacity="0.6" />
        </svg>
      </div>

      {/* Synaptic AI Waves & Nodes in Static Base SVG */}
      <svg
        viewBox="0 0 500 500"
        className="w-[125%] sm:w-full h-auto max-h-[125%]"
        fill="none"
      >
        {/* Animated Sine Waves */}
        <path
          d="M 60 380 Q 150 320, 250 380 T 440 380"
          stroke="#4ade80"
          strokeWidth="2.5"
          strokeOpacity="0.6"
          strokeLinecap="round"
          strokeDasharray="10 8"
          style={{
            animation: "bwGpuWave 4s linear infinite",
            animationPlayState: playState,
          }}
        />
        <path
          d="M 60 410 Q 160 360, 260 410 T 450 410"
          stroke="#86efac"
          strokeWidth="1.5"
          strokeOpacity="0.35"
          strokeDasharray="6 6"
          style={{
            animation: "bwGpuWave 5s linear infinite reverse",
            animationPlayState: playState,
          }}
        />

        {/* Neural AI Nodes */}
        <circle cx="150" cy="350" r="7" fill="#4ade80" />
        <circle cx="250" cy="380" r="8" fill="#86efac" />
        <circle cx="350" cy="350" r="6" fill="#4ade80" />
      </svg>
    </div>
  );
});

// =========================================================================
// 3. FOLDER 03: INFRASTRUCTURE MOTION GRAPHIC (Optimized Server Cluster)
// =========================================================================
const InfrastructureMotionGraphic = React.memo(function InfrastructureMotionGraphic({
  isInView,
}: {
  isInView: boolean;
}) {
  const playState = isInView ? "running" : "paused";

  return (
    <div className="relative w-full h-full flex items-center justify-center pointer-events-none select-none">
      {/* Rotating Resilience Ring (Div Wrapper GPU Composite) */}
      <div
        className="absolute inset-0 flex items-center justify-center will-change-transform pointer-events-none"
        style={{
          animation: "bwGpuSpin 32s linear infinite",
          animationPlayState: playState,
          transformOrigin: "center center",
        }}
      >
        <svg viewBox="0 0 500 500" className="w-[125%] sm:w-full h-auto" fill="none">
          <circle
            cx="260"
            cy="260"
            r="165"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeOpacity="0.2"
            strokeDasharray="8 8"
          />
        </svg>
      </div>

      {/* Main Server Rack Chassis and Network Topology */}
      <svg
        viewBox="0 0 500 500"
        className="w-[125%] sm:w-full h-auto max-h-[125%]"
        fill="none"
      >
        <defs>
          <radialGradient id="infraHaloGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer Halo */}
        <circle cx="260" cy="245" r="140" fill="url(#infraHaloGlow)" />
        <circle
          cx="260"
          cy="260"
          r="140"
          stroke="#7dd3fc"
          strokeWidth="1"
          strokeOpacity="0.25"
        />

        {/* Central High-Tech Server Rack Tower */}
        <g transform="translate(180, 130)">
          <rect
            x="0"
            y="0"
            width="160"
            height="230"
            rx="12"
            fill="#0c4a6e"
            fillOpacity="0.92"
            stroke="#38bdf8"
            strokeWidth="2"
          />

          {/* 5 Server Blades */}
          {[18, 58, 98, 138, 178].map((yOffset, i) => (
            <g key={i}>
              <rect
                x="12"
                y={yOffset}
                width="136"
                height="30"
                rx="6"
                fill="#082f49"
                fillOpacity="0.75"
                stroke="#38bdf8"
                strokeWidth="1"
                strokeOpacity="0.4"
              />
              <line
                x1="24"
                y1={yOffset + 15}
                x2="85"
                y2={yOffset + 15}
                stroke="#7dd3fc"
                strokeWidth="1"
                strokeOpacity="0.3"
                strokeDasharray="3 3"
              />

              {/* Hardware-Accelerated LED Blink Activity */}
              <circle
                cx="105"
                cy={yOffset + 15}
                r="3"
                fill="#4ade80"
                style={{
                  animation: `bwGpuLed1 ${1.1 + i * 0.25}s linear infinite`,
                  animationPlayState: playState,
                }}
              />
              <circle
                cx="117"
                cy={yOffset + 15}
                r="3"
                fill="#38bdf8"
                style={{
                  animation: `bwGpuLed2 ${0.9 + i * 0.2}s linear infinite`,
                  animationPlayState: playState,
                }}
              />
              <circle
                cx="129"
                cy={yOffset + 15}
                r="3"
                fill="#7dd3fc"
                style={{
                  animation: `bwGpuLed1 ${1.4 + i * 0.2}s linear infinite`,
                  animationPlayState: playState,
                }}
              />
            </g>
          ))}
        </g>

        {/* Hybrid Cloud Uplink Line */}
        <line
          x1="260"
          y1="130"
          x2="260"
          y2="60"
          stroke="#38bdf8"
          strokeWidth="2"
          strokeDasharray="4 4"
          style={{
            animation: "bwGpuDash 1.2s linear infinite",
            animationPlayState: playState,
          }}
        />

        {/* Cloud Node */}
        <g transform="translate(260, 50)">
          <circle r="16" fill="#082f49" stroke="#38bdf8" strokeWidth="1.5" />
          <path
            d="M -7 2 A 4 4 0 0 1 -3 -3 A 6 6 0 0 1 5 -2 A 4 4 0 0 1 7 2 Z"
            fill="#7dd3fc"
          />
        </g>

        {/* Multi-site Branch Nodes */}
        <path
          d="M 180 245 L 90 290"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeOpacity="0.5"
          strokeDasharray="6 4"
          style={{
            animation: "bwGpuDash 1.8s linear infinite",
            animationPlayState: playState,
          }}
        />
        <circle cx="90" cy="290" r="10" fill="#082f49" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="90" cy="290" r="3" fill="#7dd3fc" />

        <path
          d="M 340 245 L 420 290"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeOpacity="0.5"
          strokeDasharray="6 4"
          style={{
            animation: "bwGpuDash 1.8s linear infinite",
            animationPlayState: playState,
          }}
        />
        <circle cx="420" cy="290" r="10" fill="#082f49" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="420" cy="290" r="3" fill="#7dd3fc" />
      </svg>
    </div>
  );
});

// =========================================================================
// 4. FOLDER 04: FORMATION ET CONSEIL MOTION GRAPHIC (Optimized Radar)
// =========================================================================
const ConsultingMotionGraphic = React.memo(function ConsultingMotionGraphic({
  isInView,
}: {
  isInView: boolean;
}) {
  const playState = isInView ? "running" : "paused";

  return (
    <div className="relative w-full h-full flex items-center justify-center pointer-events-none select-none">
      {/* 360° Radar Sweep in GPU-Accelerated Div Wrapper */}
      <div
        className="absolute inset-0 flex items-center justify-center will-change-transform pointer-events-none"
        style={{
          animation: "bwGpuRadar 12s linear infinite",
          animationPlayState: playState,
          transformOrigin: "center center",
        }}
      >
        <svg viewBox="0 0 500 500" className="w-[125%] sm:w-full h-auto" fill="none">
          <defs>
            <linearGradient id="radarSweepOpt" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#b5aaa1" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#8a8275" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M 260 250 L 380 150 A 170 170 0 0 0 260 80 Z" fill="url(#radarSweepOpt)" />
          <line x1="260" y1="250" x2="380" y2="150" stroke="#d6cec5" strokeWidth="2" />
        </svg>
      </div>

      {/* Main Compass Rings & Strategic Roadmap Vector */}
      <svg
        viewBox="0 0 500 500"
        className="w-[125%] sm:w-full h-auto max-h-[125%]"
        fill="none"
      >
        <defs>
          <radialGradient id="consultHaloGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#b5aaa1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#5c5549" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="260" cy="250" r="130" fill="url(#consultHaloGlow)" />
        <circle cx="260" cy="250" r="170" stroke="#b5aaa1" strokeWidth="1" strokeOpacity="0.15" />
        <circle
          cx="260"
          cy="250"
          r="130"
          stroke="#b5aaa1"
          strokeWidth="1.5"
          strokeOpacity="0.25"
          strokeDasharray="6 8"
        />
        <circle cx="260" cy="250" r="90" stroke="#d6cec5" strokeWidth="1" strokeOpacity="0.35" />

        <line x1="90" y1="250" x2="430" y2="250" stroke="#b5aaa1" strokeWidth="1" strokeOpacity="0.2" />
        <line x1="260" y1="80" x2="260" y2="420" stroke="#b5aaa1" strokeWidth="1" strokeOpacity="0.2" />

        {/* Upward Ascending Roadmap Trajectory Vector */}
        <path
          d="M 120 370 Q 220 350, 260 250 T 400 130"
          stroke="#b5aaa1"
          strokeWidth="3"
          strokeOpacity="0.7"
          strokeLinecap="round"
          strokeDasharray="10 6"
          style={{
            animation: "bwGpuDash 3.5s linear infinite",
            animationPlayState: playState,
          }}
        />

        {/* 4 Roadmap Milestone Progression Nodes */}
        {[
          { cx: 140, cy: 360, label: "01. AUDIT" },
          { cx: 210, cy: 310, label: "02. FEUILLE DE ROUTE" },
          { cx: 280, cy: 230, label: "03. FORMATION" },
          { cx: 370, cy: 150, label: "04. AUTONOMIE" },
        ].map((node, i) => (
          <g key={i}>
            <circle cx={node.cx} cy={node.cy} r="7" fill="#736b5e" stroke="#d6cec5" strokeWidth="2" />
            <circle cx={node.cx} cy={node.cy} r="2.5" fill="#ffffff" />
            <text
              x={node.cx + 12}
              y={node.cy + 4}
              fill="#d6cec5"
              fontSize="9"
              fontFamily="monospace"
              fontWeight="bold"
              letterSpacing="0.12em"
              opacity="0.85"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
});

// =========================================================================
// SINGLE FOLDER CARD COMPONENT
// =========================================================================
interface FolderCardProps {
  folder: (typeof EXPERTISES_CONFIG.FOLDERS)[0];
  index: number;
  total: number;
  style?: MotionStyle;
  isInView: boolean;
}

const FolderCard = React.memo(function FolderCard({
  folder,
  index,
  total,
  style,
  isInView,
}: FolderCardProps) {
  const strongTextShadow = {
    textShadow: "0 2px 10px rgba(0, 0, 0, 0.85), 0 1px 3px rgba(0, 0, 0, 0.95)",
  };

  const titleTextShadow = {
    textShadow: "0 3px 14px rgba(0, 0, 0, 0.9), 0 1px 4px rgba(0, 0, 0, 0.95)",
  };

  return (
    <motion.div
      style={style}
      className="absolute inset-x-0 w-full h-[380px] sm:h-[430px] md:h-[480px] lg:h-[510px] rounded-[24px] sm:rounded-[32px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.35),0_4px_12px_rgba(0,0,0,0.25)] select-none cursor-default will-change-transform"
    >
      {/* 1. Folder Background Gradient */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{ background: folder.fallbackGradient }}
      />

      {/* 2. Themed Next.js Motion Graphic (Always alive and visible) */}
      <div className="absolute right-[-10%] sm:right-[-3%] md:right-0 top-0 bottom-0 w-full sm:w-[72%] md:w-[62%] lg:w-[54%] pointer-events-none flex items-center justify-center overflow-hidden opacity-80 sm:opacity-90 lg:opacity-100">
        {folder.id === "folder-01" && <ErpMotionGraphic isInView={isInView} />}
        {folder.id === "folder-02" && <WebSolutionsMotionGraphic isInView={isInView} />}
        {folder.id === "folder-03" && <InfrastructureMotionGraphic isInView={isInView} />}
        {folder.id === "folder-04" && <ConsultingMotionGraphic isInView={isInView} />}
      </div>

      {/* 4. High-Contrast Gradient Scrim for 100% Text Legibility */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20 pointer-events-none" />

      {/* 5. Content Body (Always 100% visible, never fades out) */}
      <div className="relative z-10 w-full h-full p-6 sm:p-8 md:p-10 lg:p-12 flex flex-col justify-between">
        {/* Top Tab Bar */}
        <div className="flex items-center justify-between pb-4 sm:pb-5 border-b border-white/20">
          <div className="flex items-center gap-3">
            <span
              className="font-mono text-xs sm:text-sm font-bold tracking-widest text-white px-2.5 py-1 rounded-md bg-black/40 backdrop-blur-md"
              style={strongTextShadow}
            >
              {folder.numeral}
            </span>
            <span
              className="font-mono text-xs sm:text-sm uppercase tracking-[0.2em] font-medium text-white/90"
              style={strongTextShadow}
            >
              {folder.tabLabel}
            </span>
          </div>

          <div
            className="text-[11px] sm:text-xs font-mono tracking-widest uppercase text-white/80"
            style={strongTextShadow}
          >
            {folder.numeral} / 0{total}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col justify-center my-auto py-2 sm:py-3">
          <h3
            className="text-2xl sm:text-3xl md:text-4xl lg:text-[42px] font-extrabold text-white tracking-[-0.03em] leading-tight"
            style={titleTextShadow}
          >
            {folder.title}
          </h3>

          <p
            className="text-sm sm:text-base md:text-lg text-white font-normal leading-relaxed max-w-2xl mt-2.5 sm:mt-3.5"
            style={strongTextShadow}
          >
            {folder.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5 md:gap-4 mt-5 sm:mt-7">
            {folder.points.map((pt, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-white mt-2 shrink-0 shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                />
                <span
                  className="text-xs sm:text-[13.5px] md:text-sm text-white font-medium leading-snug"
                  style={strongTextShadow}
                >
                  {pt}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

// =========================================================================
// MAIN EXPERTISES SECTION COMPONENT
// =========================================================================
export default function ExpertisesSection() {
  const containerRef = useRef<HTMLElement>(null);

  // Viewport detection: completely pauses animation loops when off-screen
  const isInView = useInView(containerRef, { margin: "250px" });

  // 1. SCROLL-DRIVEN BACKGROUND COLOR TRANSITION (#000000 -> #FFFFFF)
  const { scrollYProgress: entranceProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "start start"],
  });

  const smoothEntrance = useSpring(entranceProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.001,
  });

  const sectionBg = useTransform(
    smoothEntrance,
    [0.1, 0.75],
    [
      EXPERTISES_CONFIG.BACKGROUND.TRANSITION_COLOR_START,
      EXPERTISES_CONFIG.BACKGROUND.TRANSITION_COLOR_END,
    ]
  );

  // 2. PINNED SCROLL-STACK PROGRESS TRACKING
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.2,
    restDelta: 0.001,
  });

  // 3. FLUID FOLDER STACKING INTERPOLATIONS
  // - Folder 01: In place at start. As Folder 02 lands, scales down slightly.
  // - Folder 02: Slides up smoothly from 110% to 0% between 0.20 - 0.42.
  // - Folder 03: Slides up smoothly from 110% to 0% between 0.46 - 0.68.
  // - Folder 04: Slides up smoothly from 110% to 0% between 0.72 - 0.94.
  const folder1Scale = useTransform(smoothProgress, [0.2, 0.44, 0.7, 0.92], [1, 0.97, 0.94, 0.91]);

  const folder2Y = useTransform(smoothProgress, [0.2, 0.42], ["110%", "0%"]);
  const folder2Scale = useTransform(smoothProgress, [0.46, 0.7, 0.92], [1, 0.97, 0.94]);

  const folder3Y = useTransform(smoothProgress, [0.46, 0.68], ["110%", "0%"]);
  const folder3Scale = useTransform(smoothProgress, [0.72, 0.94], [1, 0.97]);

  const folder4Y = useTransform(smoothProgress, [0.72, 0.94], ["110%", "0%"]);

  const folders = EXPERTISES_CONFIG.FOLDERS;

  return (
    <motion.section
      ref={containerRef}
      id="expertises"
      className="relative w-full h-[430vh] text-[#000000]"
    >
      {/* Smooth top entrance gradient blend */}
      <div className="absolute top-0 inset-x-0 h-36 bg-gradient-to-b from-[#000000] via-[#000000]/40 to-transparent pointer-events-none z-10" />

      {/* Pinned Stage Viewport (Full width to hold background) */}
      <div className="sticky top-0 h-screen w-full overflow-hidden z-20">
        
        {/* Fixed 16:9 Image Background */}
        <div className="absolute inset-0 w-full h-full -z-10 pointer-events-none">
          <Image 
            src="/images/expertises-bg.webp" 
            alt="Expertises Background" 
            fill 
            className="object-cover"
            priority={false}
            unoptimized={true}
          />
        </div>

        {/* Content Wrapper */}
        <div className="w-full h-full flex flex-col justify-between py-6 sm:py-8 md:py-10 px-4 sm:px-6 lg:px-12 max-w-6xl mx-auto">
          {/* Header & Introduction */}
          <div className="pt-2 sm:pt-4 md:pt-6">
          <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#000000]" />
            <span className="text-xs font-mono font-bold tracking-[0.25em] uppercase text-[#000000]/75">
              {EXPERTISES_CONFIG.HEADER.TAG}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[44px] font-extrabold text-[#000000] tracking-[-0.03em] leading-tight">
            {EXPERTISES_CONFIG.HEADER.TITLE}
          </h2>

          <p className="text-xs sm:text-sm md:text-base text-[#000000]/85 font-normal max-w-3xl leading-relaxed mt-1.5 sm:mt-2.5">
            {EXPERTISES_CONFIG.HEADER.INTRO}
          </p>
        </div>

        {/* 4 Folder Cards Stacking Stage */}
        <div className="flex-1 relative w-full flex items-center justify-center my-auto min-h-[390px] sm:min-h-[440px] md:min-h-[490px] lg:min-h-[520px]">
          {/* FOLDER 01 */}
          <FolderCard
            folder={folders[0]}
            index={0}
            total={folders.length}
            style={{
              scale: folder1Scale,
              zIndex: 10,
            }}
            isInView={isInView}
          />

          {/* FOLDER 02 */}
          <FolderCard
            folder={folders[1]}
            index={1}
            total={folders.length}
            style={{
              y: folder2Y,
              scale: folder2Scale,
              zIndex: 20,
            }}
            isInView={isInView}
          />

          {/* FOLDER 03 */}
          <FolderCard
            folder={folders[2]}
            index={2}
            total={folders.length}
            style={{
              y: folder3Y,
              scale: folder3Scale,
              zIndex: 30,
            }}
            isInView={isInView}
          />

          {/* FOLDER 04 */}
          <FolderCard
            folder={folders[3]}
            index={3}
            total={folders.length}
            style={{
              y: folder4Y,
              zIndex: 40,
            }}
            isInView={isInView}
          />
        </div>
        </div>
      </div>
    </motion.section>
  );
}
