/**
 * Lecture des statistiques sectorielles (fonction Supabase « blackwire_sector_stats »),
 * avec la seule clé publique : la fonction ne renvoie que des agrégats anonymes.
 * En cas d'échec, on renvoie null et le positionnement retombe sur le repère d'expert.
 */
import { supabaseConfig } from "../leads/index.ts";
import { parseSectorStats, type SectorStats } from "./benchmark.ts";
import type { RadarResult } from "./scoring.ts";

export async function fetchSectorStats(result: RadarResult): Promise<SectorStats | null> {
  const { url, key } = supabaseConfig();
  const scores: Record<string, number> = { global: result.globalScore };
  for (const a of result.axes) scores[a.axis] = a.score;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/blackwire_sector_stats`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key },
      body: JSON.stringify({ p_sector: result.sectorId, p_scores: scores }),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`[radar] blackwire_sector_stats : HTTP ${res.status}`);
      return null;
    }
    return parseSectorStats(await res.json());
  } catch (e) {
    console.error("[radar] blackwire_sector_stats injoignable :", e instanceof Error ? e.message : e);
    return null;
  }
}
