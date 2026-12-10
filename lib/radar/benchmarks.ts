/**
 * Repères de comparaison du Radar Digital.
 *
 * Deux dimensions croisées, toujours séparées :
 *   - la zone : Maroc ou UE (jamais mélangées) ;
 *   - le périmètre : global (tous secteurs confondus) ou le secteur du répondant.
 *
 * Chaque repère est exprimé comme le radar : chaque axe est noté sur 100 de façon
 * indépendante (ce n'est pas un total de 100 points réparti entre les axes).
 *
 * Statut de chaque valeur :
 *   - "lu"     : chiffre repris d'une source publiée.
 *   - "estimé" : valeur déduite par Blackwire (taux d'adoption, moyenne globale) ; elle porte
 *                une fourchette et sera remplacée par une donnée publiée.
 * Un repère sectoriel absent de `sectors` n'est pas publié : il n'est ni tracé ni inventé.
 *
 * Ce fichier ne contient que des données. Les valeurs sont à mettre à jour ici seulement.
 */
import type { AxisId } from "./framework.ts";

export type BenchmarkZone = "maroc" | "ue";
export type BenchmarkScope = "global" | "secteur";
export type BenchmarkStatus = "lu" | "estimé";

export interface BenchmarkValue {
  /** Valeur centrale sur 100, tracée sur le radar. */
  value: number;
  low: number;
  high: number;
  status: BenchmarkStatus;
  note: string;
}

export interface BenchmarkSet {
  global: BenchmarkValue;
  axes: Record<AxisId, BenchmarkValue>;
  sources: { name: string; url: string }[];
}

export interface ZoneBenchmarks {
  zone: BenchmarkZone;
  /** Libellé court, pour les filtres, la légende et le PDF. */
  short: string;
  /** Repère tous secteurs confondus. */
  all: BenchmarkSet;
  /** Repères par secteur (identifiants de SECTORS). Absent = pas encore publié. */
  sectors: Partial<Record<string, BenchmarkSet>>;
  /** Ce qui permettra de remplir les repères sectoriels manquants. */
  sectorPending: string;
}

const JRC = {
  name: "JRC, réseau EDIH : Digital Maturity Assessment (EUR 40272, 2025)",
  url: "https://publications.jrc.ec.europa.eu/repository/handle/JRC140547",
};
const WB_FAT = {
  name: "Banque mondiale, Morocco Economic Update 2025 (enquête FAT 2024, 1 256 entreprises)",
  url: "https://documents1.worldbank.org/curated/en/099250107202635777/pdf/IDU-016f28a8-d4b9-4bdd-b13d-cca0a2f42ab4.pdf",
};
const WB_AI = {
  name: "Banque mondiale, AI Adoption in MENAAP (enquêtes entreprises)",
  url: "https://thedocs.worldbank.org/en/doc/c749b541398f6b28ab8a64250b52e5fa-0280032026/original/udomsaph-AIAdoption-20260120.pdf",
};

const ueAxisFromGlobal = (note: string): BenchmarkValue => ({
  value: 40,
  low: 30,
  high: 50,
  status: "estimé",
  note: `Moyenne globale PME UE, en attendant la valeur publiée pour cet axe. ${note}`,
});

export const ZONES: ZoneBenchmarks[] = [
  {
    zone: "maroc",
    short: "Maroc",
    all: {
      global: {
        value: 30,
        low: 25,
        high: 35,
        status: "estimé",
        note: "Firme marocaine typique à 2,2 sur 5 (indice de sophistication technologique FAT), converti comme le radar : (2,2 − 1) / 4 × 100.",
      },
      axes: {
        digitalisation: { value: 30, low: 25, high: 35, status: "estimé", note: "Environ 45 % des entreprises avaient leur propre site web en 2019." },
        infrastructure: { value: 22, low: 15, high: 30, status: "estimé", note: "8 % des établissements utilisent un ERP et 31 % un logiciel spécialisé (FAT 2024)." },
        data: { value: 28, low: 20, high: 35, status: "estimé", note: "Aucune source marocaine directe : proche du repère global." },
        ia: { value: 10, low: 5, high: 15, status: "estimé", note: "Adoption de l'IA quasi nulle dans les entreprises marocaines interrogées." },
        competences: { value: 30, low: 25, high: 35, status: "estimé", note: "Aucune source marocaine directe : repère global." },
      },
      sources: [WB_FAT, WB_AI],
    },
    sectors: {},
    sectorPending: "Aucune étude marocaine publiée par secteur : repère calculé dès 30 réponses Blackwire du secteur, ou à la sortie de l'étude GIZ sur les TPME.",
  },
  {
    zone: "ue",
    short: "UE",
    all: {
      global: { value: 40, low: 40, high: 40, status: "lu", note: "Score moyen des PME évaluées par l'EU DMA (plus de 10 000 PME)." },
      axes: {
        digitalisation: ueAxisFromGlobal("La stratégie digitale fait partie des dimensions les mieux notées."),
        infrastructure: ueAxisFromGlobal("La préparation numérique fait partie des dimensions les moins bien notées."),
        data: ueAxisFromGlobal("La gestion des données fait partie des dimensions les mieux notées."),
        ia: { value: 19, low: 19, high: 19, status: "lu", note: "Dimension Automatisation & IA : moyenne de 19 sur 100." },
        competences: ueAxisFromGlobal("La dimension humaine fait partie des dimensions les mieux notées."),
      },
      sources: [JRC],
    },
    sectors: {},
    sectorPending: "Moyennes par secteur publiées par le JRC (figures 30 et 31 du rapport EUR 40272), entre 30 et 50 sur 100 : à reporter ici.",
  },
];

export interface ResolvedBenchmark {
  zone: BenchmarkZone;
  scope: BenchmarkScope;
  /** Ex. « Maroc · tous secteurs », « UE · Santé ». */
  label: string;
  short: string;
  /** null : repère sectoriel pas encore publié. */
  set: BenchmarkSet | null;
  pending: string;
}

export function getZone(zone: BenchmarkZone): ZoneBenchmarks {
  return ZONES.find((z) => z.zone === zone)!;
}

export function resolveBenchmark(zone: BenchmarkZone, scope: BenchmarkScope, sectorId: string, sectorLabel: string): ResolvedBenchmark {
  const z = getZone(zone);
  const set = scope === "global" ? z.all : (z.sectors[sectorId] ?? null);
  return {
    zone,
    scope,
    label: `${z.short} · ${scope === "global" ? "tous secteurs" : sectorLabel}`,
    short: z.short,
    set,
    pending: z.sectorPending,
  };
}

/** Texte court d'une valeur : « 19 » si lue, « ≈ 22 (15–30) » si estimée. */
export function formatBenchmark(v: BenchmarkValue): string {
  const value = Math.round(v.value);
  return v.status === "lu" ? `${value}` : `≈ ${value} (${v.low}–${v.high})`;
}
