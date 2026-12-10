import type { Metadata } from "next";
import RadarClient from "@/components/radar/RadarClient";
import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema, radarServiceSchema } from "@/lib/seo/schema";

export const metadata: Metadata = {
  title: { absolute: "Radar Digital : diagnostic gratuit de maturité digitale et IA" },
  description:
    "Diagnostic gratuit en 5 minutes : radar sur 5 axes, score sur 100, feuille de route et rappel d'un consultant sous 48 h. Visio ou présentiel au Maroc.",
  alternates: { canonical: "/radar" },
};

export default function RadarPage() {
  return (
    <>
      <JsonLd data={[radarServiceSchema(), breadcrumbSchema([{ name: "Accueil", path: "" }, { name: "Radar Digital", path: "/radar" }])]} />
      <RadarClient />
    </>
  );
}
