/**
 * Repères de comparaison du Radar Digital : Maroc seul et UE seule.
 *
 * Chaque repère est exprimé comme le radar : chaque axe est noté sur 100 de façon
 * indépendante (ce n'est pas un total de 100 points réparti entre les axes).
 * Les deux zones ne sont jamais mélangées.
 *
 * Statut de chaque valeur :
 *   - "lu"     : chiffre repris d'une source publiée.
 *   - "estimé" : valeur déduite par Blackwire à partir de taux d'adoption ou d'une moyenne
 *                globale ; elle porte une fourchette et sera remplacée par une donnée publiée.
 *
 * Ce fichier ne contient que des données. Les valeurs sont à mettre à jour ici seulement.
 */
import type { AxisId } from "./framework.ts";

export type BenchmarkZone = "maroc" | "ue";
export type BenchmarkScope = "tous" | "secteur";
export type BenchmarkStatus = "lu" | "estimé";

export interface BenchmarkValue {
  /** Valeur centrale sur 100, tracée sur le radar. */
  value: number;
  low: number;
  high: number;
  status: BenchmarkStatus;
  note: string;
}

export interface Benchmark {
  zone: BenchmarkZone;
  label: string;
  /** Libellé court, pour la légende et le PDF. */
  short: string;
  scope: BenchmarkScope;
  global: BenchmarkValue;
  axes: Record<AxisId, BenchmarkValue>;
  sources: { name: string; url: string }[];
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

/** Repères « tous secteurs confondus ». Les repères par secteur viendront plus tard. */
export const BENCHMARKS: Benchmark[] = [
  {
    zone: "maroc",
    label: "Maroc, tous secteurs",
    short: "Maroc",
    scope: "tous",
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
  {
    zone: "ue",
    label: "UE, tous secteurs",
    short: "UE",
    scope: "tous",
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
];

export function getBenchmark(zone: BenchmarkZone): Benchmark {
  return BENCHMARKS.find((b) => b.zone === zone)!;
}

/** Texte court d'une valeur : « 19 » si lue, « ≈ 22 (15–30) » si estimée. */
export function formatBenchmark(v: BenchmarkValue): string {
  const value = Math.round(v.value);
  return v.status === "lu" ? `${value}` : `≈ ${value} (${v.low}–${v.high})`;
}
