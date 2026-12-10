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

const EUROSTAT_AI = {
  name: "Eurostat, Use of artificial intelligence in enterprises (2024)",
  url: "https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Use_of_artificial_intelligence_in_enterprises",
};
const SANTE_MA = {
  name: "TelQuel, Digitalisation des cabinets médicaux (2026), enquête Doukkali",
  url: "https://telquel.ma/2026/05/05/digitalisation-des-cabinets-medicaux-un-marche-en-pleine-expansion_1987826",
};
const BAM = {
  name: "Bank Al-Maghrib, Rapport annuel sur la supervision bancaire 2024",
  url: "https://www.bkam.ma/content/download/828688/9035256/Rapport%20DSB%202024.pdf",
};
const UN_EGOV = {
  name: "ONU DESA, E-Government Survey 2024 : profil Maroc",
  url: "https://publicadministration.un.org/egovkb/en-us/Data/Country-Information/id/115-Morocco",
};

type Offsets = Partial<Record<AxisId | "global", number>>;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * Repère sectoriel estimé = repère de la zone + décalage justifié par une source sectorielle.
 * Faute de moyenne sectorielle publiée, la fourchette est élargie à ±10 points.
 * `reasons` explique chaque décalage non nul ; `fallback` s'applique aux axes sans décalage.
 */
function sectorEstimate(
  base: BenchmarkSet,
  offsets: Offsets,
  reasons: Partial<Record<AxisId | "global", string>>,
  fallback: string,
  extraSources: { name: string; url: string }[],
  globalOverride?: BenchmarkValue,
): BenchmarkSet {
  const make = (key: AxisId | "global", v: BenchmarkValue): BenchmarkValue => {
    const off = offsets[key] ?? 0;
    const value = clamp(v.value + off);
    const note = off !== 0 ? `${off > 0 ? "+" : ""}${off} points par rapport au repère global : ${reasons[key]}` : fallback;
    return { value, low: clamp(value - 10), high: clamp(value + 10), status: "estimé", note };
  };
  const axes = Object.fromEntries(
    (Object.keys(base.axes) as AxisId[]).map((a) => [a, make(a, base.axes[a])]),
  ) as Record<AxisId, BenchmarkValue>;
  const sources = [...base.sources, ...extraSources].filter((src, i, all) => all.findIndex((x) => x.url === src.url) === i);
  return { global: globalOverride ?? make("global", base.global), axes, sources };
}

const ueAxisFromGlobal = (note: string): BenchmarkValue => ({
  value: 40,
  low: 30,
  high: 50,
  status: "estimé",
  note: `Moyenne globale PME UE, en attendant la valeur publiée pour cet axe. ${note}`,
});

const MAROC_ALL: BenchmarkSet = {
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
};

const UE_ALL: BenchmarkSet = {
  global: { value: 40, low: 40, high: 40, status: "lu", note: "Score moyen des PME évaluées par l'EU DMA (plus de 10 000 PME)." },
  axes: {
    digitalisation: ueAxisFromGlobal("La stratégie digitale fait partie des dimensions les mieux notées."),
    infrastructure: ueAxisFromGlobal("La préparation numérique fait partie des dimensions les moins bien notées."),
    data: ueAxisFromGlobal("La gestion des données fait partie des dimensions les mieux notées."),
    ia: { value: 19, low: 19, high: 19, status: "lu", note: "Dimension Automatisation & IA : moyenne de 19 sur 100." },
    competences: ueAxisFromGlobal("La dimension humaine fait partie des dimensions les mieux notées."),
  },
  sources: [JRC],
};

const MA_NONE = "Aucune donnée marocaine publiée pour ce secteur et cet axe : repère Maroc global, fourchette élargie à ±10.";
const UE_NONE = "Moyenne sectorielle non lue (JRC figure 30, Eurostat isoc_e_diin2) : repère UE global, fourchette élargie à ±10.";
/** JRC : les moyennes sectorielles vont de 30 à 50 sur 100, sauf l'agriculture. */
const UE_SECTOR_GLOBAL: BenchmarkValue = {
  value: 40,
  low: 30,
  high: 50,
  status: "estimé",
  note: "Le JRC indique des moyennes sectorielles comprises entre 30 et 50 sur 100 (hors agriculture) ; valeur exacte du secteur non lue.",
};

export const ZONES: ZoneBenchmarks[] = [
  {
    zone: "maroc",
    short: "Maroc",
    all: MAROC_ALL,
    sectors: {
      sante: sectorEstimate(
        MAROC_ALL,
        { data: 5, infrastructure: 5, global: 2 },
        {
          data: "plus de 60 % des spécialistes et environ 30 % des généralistes ont un dossier patient informatisé ; la moitié des cliniques privées en déclarent un.",
          infrastructure: "les services de santé détiennent 14 % des terminaux de paiement installés, deuxième secteur après la grande distribution.",
          global: "effet des axes Data et Infrastructure.",
        },
        MA_NONE,
        [SANTE_MA, BAM],
      ),
      liberal: sectorEstimate(MAROC_ALL, {}, {}, MA_NONE, []),
      industrie: sectorEstimate(
        MAROC_ALL,
        {},
        {},
        "Enquête FAT : secteurs contrastés (automobile et habillement au-dessus de la moyenne ; sidérurgie, agroalimentaire et cuir en dessous) : repère global, fourchette élargie à ±10.",
        [],
      ),
      retail: sectorEstimate(
        MAROC_ALL,
        { infrastructure: -5, data: -5, global: -3 },
        {
          infrastructure: "enquête FAT : le commerce de gros et de détail est sous la médiane nationale de sophistication technologique.",
          data: "enquête FAT : le commerce de gros et de détail est sous la médiane nationale de sophistication technologique.",
          global: "commerce de gros et de détail sous la médiane nationale (FAT).",
        },
        MA_NONE,
        [BAM],
      ),
      services: sectorEstimate(
        MAROC_ALL,
        { digitalisation: 5, global: 2 },
        {
          digitalisation: "enquête FAT : hébergement et autres services au-dessus de la moyenne ; administration : indice ONU de services en ligne 0,56 (rang EGDI 90 sur 193 en 2024).",
          global: "effet de l'axe Digitalisation.",
        },
        MA_NONE,
        [UN_EGOV],
      ),
      autre: sectorEstimate(MAROC_ALL, {}, {}, MA_NONE, []),
    },
    sectorPending: "Aucune étude marocaine publiée par secteur : repère calculé dès 30 réponses Blackwire du secteur, ou à la sortie de l'étude GIZ sur les TPME.",
  },
  {
    zone: "ue",
    short: "UE",
    all: UE_ALL,
    sectors: {
      sante: sectorEstimate(UE_ALL, {}, {}, UE_NONE, [], UE_SECTOR_GLOBAL),
      liberal: sectorEstimate(
        UE_ALL,
        { ia: 10 },
        { ia: "30,5 % des entreprises des activités spécialisées, scientifiques et techniques utilisent l'IA, contre 13,5 % en moyenne (Eurostat 2024)." },
        UE_NONE,
        [EUROSTAT_AI],
        UE_SECTOR_GLOBAL,
      ),
      industrie: sectorEstimate(UE_ALL, {}, {}, UE_NONE, [], UE_SECTOR_GLOBAL),
      retail: sectorEstimate(UE_ALL, {}, {}, UE_NONE, [], UE_SECTOR_GLOBAL),
      services: sectorEstimate(UE_ALL, {}, {}, UE_NONE, [], UE_SECTOR_GLOBAL),
      autre: sectorEstimate(UE_ALL, {}, {}, UE_NONE, [], UE_SECTOR_GLOBAL),
    },
    sectorPending: "Moyennes par secteur publiées par le JRC (figures 30 et 31 du rapport EUR 40272) : à reporter ici.",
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
