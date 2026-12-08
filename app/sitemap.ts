import type { MetadataRoute } from "next";
import { company } from "@/config/company";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: "", priority: 1 },
    { path: "/radar", priority: 0.9 },
    { path: "/contact", priority: 0.6 },
    { path: "/mentions-legales", priority: 0.2 },
    { path: "/politique-confidentialite", priority: 0.2 },
  ];
  return pages.map((p) => ({ url: `${company.url}${p.path}`, priority: p.priority }));
}
