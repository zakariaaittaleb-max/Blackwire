import type { Metadata } from "next";
import RadarClient from "@/components/radar/RadarClient";

export const metadata: Metadata = {
  title: "Radar Digital Blackwire — diagnostic de maturité digitale et IA",
  description:
    "En 5 minutes, mesurez la maturité de votre organisation sur 5 axes : digitalisation, infrastructure et ERP, data workflows, automatisation et IA, compétences digitales. Radar, score, feuille de route et rappel d'un consultant sous 48 h.",
};

export default function RadarPage() {
  return <RadarClient />;
}
