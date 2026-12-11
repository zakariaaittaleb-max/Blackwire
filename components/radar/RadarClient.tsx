"use client";

import dynamic from "next/dynamic";
import { AXES, QUESTIONS } from "@/lib/radar/framework";

/**
 * Pendant le chargement, et pour les robots (Google, moteurs IA) qui lisent le HTML sans
 * exécuter le JavaScript : la même introduction que l'écran d'accueil du Radar, en statique.
 */
function RadarIntroFallback() {
  return (
    <div className="min-h-screen" style={{ background: "#0B0C0E", color: "#F5F3EE" }}>
      <div className="h-16" />
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24">
        <p className="text-[13px] uppercase tracking-[0.16em] font-semibold" style={{ color: "#EFBF04" }}>
          Radar Digital Blackwire
        </p>
        <h1 className="mt-5 max-w-3xl text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-[-0.035em] leading-[1.05] text-balance">
          Où en est votre organisation face au digital et à l&apos;IA&nbsp;?
        </h1>
        <p className="mt-6 text-[17px] leading-relaxed max-w-xl" style={{ color: "rgba(245,243,238,0.72)" }}>
          {QUESTIONS.length} questions, environ 5 minutes. Vous obtenez votre radar de maturité sur {AXES.length} axes, un score sur 100, une feuille de route priorisée. Un consultant vous rappelle sous 48&nbsp;h pour en parler.
        </p>
      </div>
    </div>
  );
}

// Le parcours dépend de sessionStorage (reprise des réponses) : rendu côté client uniquement.
const RadarExperience = dynamic(() => import("./RadarExperience"), {
  ssr: false,
  loading: () => <RadarIntroFallback />,
});

export default function RadarClient() {
  return <RadarExperience />;
}
