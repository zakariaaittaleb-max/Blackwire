/**
 * Calculs du tableau de bord admin. Fonctions pures, partagées par le navigateur
 * (graphiques), le serveur (export Excel) et les tests.
 */
import { AXES, COMPANY_SIZES, SECTORS, type AxisId } from "../radar/framework.ts";
import { LEVEL_NAMES, STATUS_LABELS, sectorLabel, sectorSyntheses, type Lead, type SectorReference, type SectorSynthesis } from "./data.ts";

export interface Filters {
  /** Bornes incluses, au format AAAA-MM-JJ (vide = sans borne). */
  from: string;
  to: string;
  sectors: string[];
  sizes: string[];
  sources: string[];
  statuses: string[];
}

export const EMPTY_FILTERS: Filters = { from: "", to: "", sectors: [], sizes: [], sources: [], statuses: [] };

const round1 = (n: number) => Math.round(n * 10) / 10;
const day = (iso: string) => iso.slice(0, 10);

export function applyFilters(leads: Lead[], f: Filters): Lead[] {
  return leads.filter(
    (l) =>
      (!f.from || day(l.created_at) >= f.from) &&
      (!f.to || day(l.created_at) <= f.to) &&
      (!f.sectors.length || f.sectors.includes(l.sector_id ?? "")) &&
      (!f.sizes.length || f.sizes.includes(l.size_id ?? "")) &&
      (!f.sources.length || f.sources.includes(l.source)) &&
      (!f.statuses.length || f.statuses.includes(l.status)),
  );
}

/** Diagnostics Radar complets, hors leads exclus des statistiques. */
export function includedDiagnostics(leads: Lead[], excluded: ReadonlySet<string>): Lead[] {
  return leads.filter((l) => l.source === "radar" && l.global_score !== null && !excluded.has(l.id));
}

/* ───────────────────────── Repère « recherche » vs données ───────────────────────── */

export interface AxisComparison {
  id: AxisId;
  name: string;
  short: string;
  research: number | null;
  data: number | null;
  /** Données − recherche, en points. */
  gap: number | null;
}

export interface Comparison {
  id: string;
  label: string;
  /** Diagnostics pris en compte côté données. */
  n: number;
  axes: AxisComparison[];
  globalResearch: number | null;
  globalData: number | null;
  /** Source(s) du repère « recherche ». */
  sources: string[];
}

/** Score global attendu d'un secteur selon son repère, pondéré comme le score du Radar. */
export function referenceGlobal(ref: SectorReference): number {
  const weights = SECTORS.find((s) => s.id === ref.sector_id)?.weights;
  if (!weights) return round1(AXES.reduce((s, a) => s + ref[a.id], 0) / AXES.length);
  return round1(AXES.reduce((s, a) => s + ref[a.id] * weights[a.id], 0));
}

/**
 * Compare le repère « recherche » d'un secteur (ou de l'ensemble) aux diagnostics collectés.
 * Pour « tous », le repère est la moyenne des repères sectoriels, pondérée par le nombre
 * de diagnostics de chaque secteur (ou simple moyenne s'il n'y en a aucun).
 */
export function compareSector(sectorId: string, diagnostics: Lead[], references: SectorReference[]): Comparison {
  const all = sectorId === "tous";
  const pool = all ? diagnostics : diagnostics.filter((d) => d.sector_id === sectorId);
  const synth = sectorSyntheses(pool).all;

  let research: Record<AxisId, number> | null = null;
  let globalResearch: number | null = null;
  let sources: string[] = [];
  if (all) {
    const counts = references.map((r) => diagnostics.filter((d) => d.sector_id === r.sector_id).length);
    const total = counts.reduce((a, b) => a + b, 0);
    const w = references.map((_, i) => (total ? counts[i] / total : 1 / references.length));
    if (references.length) {
      research = Object.fromEntries(AXES.map((a) => [a.id, round1(references.reduce((s, r, i) => s + r[a.id] * w[i], 0))])) as Record<AxisId, number>;
      globalResearch = round1(references.reduce((s, r, i) => s + referenceGlobal(r) * w[i], 0));
      sources = [...new Set(references.map((r) => r.source).filter(Boolean))];
    }
  } else {
    const ref = references.find((r) => r.sector_id === sectorId);
    if (ref) {
      research = Object.fromEntries(AXES.map((a) => [a.id, ref[a.id]])) as Record<AxisId, number>;
      globalResearch = referenceGlobal(ref);
      sources = ref.source ? [ref.source] : [];
    }
  }

  return {
    id: sectorId,
    label: all ? "Tous secteurs" : sectorLabel(sectorId),
    n: synth.n,
    axes: synth.axes.map((a) => {
      const r = research ? research[a.id] : null;
      return { id: a.id, name: a.name, short: a.short, research: r, data: a.mean, gap: r !== null && a.mean !== null ? round1(a.mean - r) : null };
    }),
    globalResearch,
    globalData: synth.globalMean,
    sources,
  };
}

/* ───────────────────────── Répartitions ───────────────────────── */

export interface Count {
  key: string;
  label: string;
  value: number;
}

export function countBy(leads: Lead[], dim: "sector" | "size" | "level" | "status" | "source"): Count[] {
  const keys: { key: string; label: string }[] =
    dim === "sector"
      ? SECTORS.map((s) => ({ key: s.id, label: s.label }))
      : dim === "size"
        ? COMPANY_SIZES.map((s) => ({ key: s.id, label: s.label }))
        : dim === "level"
          ? LEVEL_NAMES.map((n, i) => ({ key: String(i + 1), label: `${i + 1} · ${n}` }))
          : dim === "status"
            ? Object.entries(STATUS_LABELS).map(([key, label]) => ({ key, label }))
            : [
                { key: "radar", label: "Radar" },
                { key: "contact", label: "Contact" },
              ];
  const value = (l: Lead) =>
    dim === "sector" ? l.sector_id : dim === "size" ? l.size_id : dim === "level" ? String(l.global_level ?? "") : dim === "status" ? l.status : l.source;
  return keys.map((k) => ({ ...k, value: leads.filter((l) => value(l) === k.key).length }));
}

/** Lundi (UTC) de la semaine d'une date ISO, au format AAAA-MM-JJ. */
export function weekStart(iso: string): string {
  const d = new Date(iso);
  const dow = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow)).toISOString().slice(0, 10);
}

/** Leads par semaine, sans trou entre la première et la dernière semaine (au plus 104 semaines). */
export function weeklyCounts(leads: Lead[]): { week: string; radar: number; contact: number }[] {
  if (!leads.length) return [];
  const weeks = leads.map((l) => weekStart(l.created_at)).sort();
  const out: { week: string; radar: number; contact: number }[] = [];
  let cur = new Date(`${weeks[weeks.length - 1]}T00:00:00Z`);
  const first = new Date(`${weeks[0]}T00:00:00Z`);
  while (cur >= first && out.length < 104) {
    const w = cur.toISOString().slice(0, 10);
    const inWeek = leads.filter((l) => weekStart(l.created_at) === w);
    out.unshift({ week: w, radar: inWeek.filter((l) => l.source === "radar").length, contact: inWeek.filter((l) => l.source === "contact").length });
    cur = new Date(cur.getTime() - 7 * 86400000);
  }
  return out;
}

export function syntheses(diagnostics: Lead[]): { all: SectorSynthesis; sectors: SectorSynthesis[] } {
  return sectorSyntheses(diagnostics);
}
