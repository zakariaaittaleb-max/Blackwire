"use client";

import dynamic from "next/dynamic";

// Le parcours dépend de sessionStorage (reprise des réponses) : rendu côté client uniquement.
const RadarExperience = dynamic(() => import("./RadarExperience"), {
  ssr: false,
  loading: () => <div className="min-h-screen" style={{ background: "#0B0C0E" }} />,
});

export default function RadarClient() {
  return <RadarExperience />;
}
