/**
 * Positionnement sectoriel du Radar. Fonctions pures, sans accès réseau.
 *
 * Méthode (moyenne bayésienne, « shrinkage ») :
 *   repère = (K × repère d'expert + n × moyenne observée) / (K + n), avec K = BENCHMARK_PRIOR_WEIGHT.
 *   - Sans réponse (ou moins de 5), le repère est l'hypothèse d'expert du secteur.
 *   - Plus les réponses du secteur s'accumulent, plus le repère se rapproche de la réalité mesurée.
 *   - Le rang (« mieux que X % ») n'est affiché qu'à partir de BENCHMARK_MIN_PERCENTILE répondants.
 * Le répondant n'est jamais comparé à lui-même : les statistiques sont lues avant l'enregistrement.
 */
import {
  AXES,
  BENCHMARK_MIN_PERCENTILE,
  BENCHMARK_PRIOR_WEIGHT,
  BENCHMARK_TOLERANCE,
  type AxisId,
} from "./framework.ts";
import { getSector, type RadarResult } from "./scoring.ts";

export type StatKey = AxisId | "global";

/** Agrégats renvoyés par la fonction Supabase blackwire_sector_stats. */
export interface SectorStats {
  /** Nombre de répondants du secteur (une réponse par e-mail). */
  n: number;
  /** Moyennes observées, absentes sous 5 répondants. */
  mean: Partial<Record<StatKey, number>> | null;
  /** Part (en %) des répondants sous le score donné, absente sous 5 répondants. */
  below: Partial<Record<StatKey, number>> | null;
}

export type Verdict = "au-dessus" | "dans la moyenne" | "en dessous";

export interface PositionItem {
  key: StatKey;
  score: number;
  /** Repère du secteur sur 100. */
  reference: number;
  /** Écart au repère, en points. */
  gap: number;
  verdict: Verdict;
  /** Rang dans le secteur (« mieux que X % »), seulement si l'effectif le permet. */
  percentile: number | null;
}

export interface Positioning {
  sectorLabel: string;
  /** Répondants réels pris en compte. */
  n: number;
  /** Part des réponses réelles dans le repère, de 0 à 1. */
  dataShare: number;
  basis: "estimation" | "mixte";
  global: PositionItem;
  axes: PositionItem[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function verdictOf(gap: number): Verdict {
  if (gap > BENCHMARK_TOLERANCE) return "au-dessus";
  if (gap < -BENCHMARK_TOLERANCE) return "en dessous";
  return "dans la moyenne";
}

/** Repère d'expert global d'un secteur : moyenne de ses repères par axe, pondérée comme le score. */
export function priorGlobal(sectorId: string): number {
  const s = getSector(sectorId);
  return round1(AXES.reduce((sum, a) => sum + s.reference[a.id] * s.weights[a.id], 0));
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Lit la réponse brute de Supabase ; renvoie null si elle n'a pas la forme attendue. */
export function parseSectorStats(raw: unknown): SectorStats | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const n = Number(r.n);
  if (!Number.isInteger(n) || n < 0) return null;
  const pick = (v: unknown): Partial<Record<StatKey, number>> | null => {
    if (!v || typeof v !== "object") return null;
    const out: Partial<Record<StatKey, number>> = {};
    for (const k of ["global", ...AXES.map((a) => a.id)] as StatKey[]) {
      const x = Number((v as Record<string, unknown>)[k]);
      if (Number.isFinite(x)) out[k] = x;
    }
    return out;
  };
  return { n, mean: pick(r.mean), below: pick(r.below) };
}

export function computePositioning(result: RadarResult, stats: SectorStats | null): Positioning {
  const sector = getSector(result.sectorId);
  const n = stats?.n ?? 0;
  const hasMeans = !!stats?.mean && n > 0;
  const showRank = n >= BENCHMARK_MIN_PERCENTILE && !!stats?.below;
  const K = BENCHMARK_PRIOR_WEIGHT;

  const item = (key: StatKey, score: number, prior: number): PositionItem => {
    const observed = stats?.mean?.[key];
    const reference = hasMeans && isFiniteNumber(observed) ? round1((K * prior + n * observed) / (K + n)) : prior;
    const gap = round1(score - reference);
    const rank = stats?.below?.[key];
    return {
      key,
      score,
      reference,
      gap,
      verdict: verdictOf(gap),
      percentile: showRank && isFiniteNumber(rank) ? Math.round(rank) : null,
    };
  };

  const effectiveN = hasMeans ? n : 0;
  return {
    sectorLabel: sector.label,
    n,
    dataShare: round1(effectiveN / (K + effectiveN)),
    basis: effectiveN > 0 ? "mixte" : "estimation",
    global: item("global", result.globalScore, priorGlobal(sector.id)),
    axes: result.axes.map((a) => item(a.axis, a.score, sector.reference[a.axis])),
  };
}

/** Phrase de synthèse du positionnement global. */
export function positioningSentence(p: Positioning): string {
  const g = p.global;
  const abs = Math.abs(Math.round(g.gap));
  const head =
    g.verdict === "au-dessus"
      ? `Votre score est supérieur de ${abs} points au repère de votre secteur`
      : g.verdict === "en dessous"
        ? `Votre score est inférieur de ${abs} points au repère de votre secteur`
        : "Votre score est dans la moyenne de votre secteur";
  const rank = g.percentile !== null ? `, mieux que ${g.percentile} % des entreprises du secteur ayant répondu` : "";
  return `${head} (${p.sectorLabel.toLowerCase()} : ${Math.round(g.reference)}/100)${rank}.`;
}

/** Explication de la base du repère, à afficher à côté du positionnement. */
export function basisNote(p: Positioning): string {
  if (p.basis === "estimation") {
    return "Repère estimé par Blackwire pour une PME marocaine de ce secteur. Il sera affiné par les réponses réelles à mesure qu'elles s'accumulent.";
  }
  const share = Math.round(p.dataShare * 100);
  return `Repère calculé sur ${p.n} entreprises du secteur ayant fait le Radar, combinées à l'estimation Blackwire (part des réponses réelles : ${share} %).`;
}
