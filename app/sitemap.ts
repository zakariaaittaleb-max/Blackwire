import type { MetadataRoute } from "next";
import { company } from "@/config/company";
import { GUIDES } from "@/lib/content/guides";

/** Date de dernière modification réelle du contenu : à mettre à jour lors d'un changement de texte. */
const CONTENT_UPDATED = new Date("2026-12-19");

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/radar", priority: 0.9, changeFrequency: "monthly" },
    { path: "/a-propos", priority: 0.5, changeFrequency: "yearly" },
    { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
    { path: "/mentions-legales", priority: 0.2, changeFrequency: "yearly" },
    { path: "/politique-confidentialite", priority: 0.2, changeFrequency: "yearly" },
  ];
  const entries = pages.map((p) => ({
    url: `${company.url}${p.path}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
  const guides = [
    { url: `${company.url}/guides`, lastModified: new Date(Math.max(...GUIDES.map((g) => +new Date(g.updated)))), changeFrequency: "monthly" as const, priority: 0.7 },
    ...GUIDES.map((g) => ({ url: `${company.url}/guides/${g.slug}`, lastModified: new Date(g.updated), changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
  return [...entries, ...guides];
}
