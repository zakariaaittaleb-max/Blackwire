import type { MetadataRoute } from "next";
import { company } from "@/config/company";

/**
 * Robots d'indexation, y compris ceux des moteurs génératifs (GEO) : on les autorise
 * explicitement pour que Blackwire puisse être lu, et donc cité, par ChatGPT, Claude,
 * Perplexity, Gemini, Copilot et Apple Intelligence. Seule l'API reste fermée.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: "/api/" },
    ],
    sitemap: `${company.url}/sitemap.xml`,
    host: company.url,
  };
}
