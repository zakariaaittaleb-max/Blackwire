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
 *   - "estimé" : valeur déduite par Blackwire à partir de chiffres publiés (méthode dans la note) ;
 *                elle porte une fourchette et sera remplacée par une donnée publiée.
 * Vérification des valeurs et des sources : décembre 2026, sources primaires lues en entier.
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
  name: "JRC, réseau EDIH : Digital Maturity Assessment (JRC140547, EUR 40272, 2025), tableau 2 et figures 28, 30, 31",
  url: "https://publications.jrc.ec.europa.eu/repository/bitstream/JRC140547/JRC140547_01.pdf",
};
const WB_FAT = {
  name: "Banque mondiale, Morocco Economic Update été 2026, chap. 3 (enquête FAT 2024, 1 256 entreprises de 5 salariés et plus)",
  url: "https://documents1.worldbank.org/curated/en/099250107202635777/pdf/IDU-016f28a8-d4b9-4bdd-b13d-cca0a2f42ab4.pdf",
};
const WB_ES = {
  name: "Banque mondiale, Enterprise Survey Maroc 2023 (598 entreprises), profil pays",
  url: "https://espanol.enterprisesurveys.org/content/dam/enterprisesurveys/documents/country/Morocco-2023.pdf",
};
const WB_AI = {
  name: "Banque mondiale, AI Adoption in MENAAP (enquêtes entreprises, 2026)",
  url: "https://thedocs.worldbank.org/en/doc/c749b541398f6b28ab8a64250b52e5fa-0280032026/original/udomsaph-AIAdoption-20260120.pdf",
};
const HCP = {
  name: "HCP, Intégration des TIC au niveau entreprises au Maroc (enquêtes 2019 et 2020)",
  url: "https://www.hcp.ma/file/233201/",
};
const EUROSTAT_AI = {
  name: "Eurostat, Artificial intelligence by NACE Rev. 2 activity (isoc_eb_ain2), entreprises de 10 salariés et plus",
  url: "https://ec.europa.eu/eurostat/databrowser/view/isoc_eb_ain2/default/table",
};
const EUROSTAT_DII = {
  name: "Eurostat, Digital Intensity by NACE Rev. 2 activity (isoc_e_diin2), entreprises de 10 salariés et plus",
  url: "https://ec.europa.eu/eurostat/databrowser/view/isoc_e_diin2/default/table",
};
const SANTE_MA = {
  name: "TelQuel, Digitalisation des cabinets médicaux (2026), enquête Doukkali",
  url: "https://telquel.ma/2026/05/05/digitalisation-des-cabinets-medicaux-un-marche-en-pleine-expansion_1987826",
};

type Source = { name: string; url: string };
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const lu = (value: number, note: string): BenchmarkValue => ({ value, low: value, high: value, status: "lu", note });
const est = (value: number, low: number, high: number, note: string): BenchmarkValue => ({ value, low, high, status: "estimé", note });
const uniq = (sources: Source[]) => sources.filter((src, i, all) => all.findIndex((x) => x.url === src.url) === i);

const UE_ALL: BenchmarkSet = {
  global: lu(40, "Score moyen des 8 327 PME évaluées par l'EU DMA jusqu'en septembre 2024 (JRC, tableau 2)."),
  axes: {
    digitalisation: lu(47, "Dimension Digital Business Strategy : moyenne de 47 sur 100 (JRC, tableau 2)."),
    infrastructure: lu(34, "Dimension Digital Readiness : moyenne de 34 sur 100 ; technologies de base 50, avancées 18 (JRC, tableau 2)."),
    data: lu(49, "Dimension Data Management : moyenne de 49 sur 100 (JRC, tableau 2)."),
    ia: lu(19, "Dimension Automation & AI : moyenne de 19 sur 100 (JRC, tableau 2)."),
    competences: lu(50, "Dimension Human-Centric Digitalisation : moyenne de 50 sur 100 ; compétences 46, engagement 54 (JRC, tableau 2)."),
  },
  sources: [JRC],
};

/**
 * Repère UE d'un secteur : le score global du secteur est publié (JRC, figures 30 et 31), pas ses dimensions.
 * Chaque axe = dimension UE × (score du secteur ÷ 40), fourchette ±5.
 */
function ueSector(global: BenchmarkValue, extra: Source[] = [], axisNotes: Partial<Record<AxisId, string>> = {}): BenchmarkSet {
  const ratio = global.value / UE_ALL.global.value;
  const axes = Object.fromEntries(
    (Object.keys(UE_ALL.axes) as AxisId[]).map((a) => {
      const value = clamp(UE_ALL.axes[a].value * ratio);
      const note = `Dimension UE (${UE_ALL.axes[a].value}) mise à l'échelle du score du secteur (${String(global.value).replace(".", ",")} / 40) : le JRC ne publie pas les dimensions par secteur.${axisNotes[a] ? ` ${axisNotes[a]}` : ""}`;
      return [a, est(value, clamp(value - 5), clamp(value + 5), note)];
    }),
  ) as Record<AxisId, BenchmarkValue>;
  return { global, axes, sources: uniq([JRC, ...extra]) };
}

const MAROC_ALL: BenchmarkSet = {
  global: est(
    21,
    16,
    27,
    "Enquête FAT 2024 : entreprise marocaine moyenne vers 1,7 (industrie) et 1,8 (services) sur 5. Conversion directe : 19 ; recalée sur l'échelle EU DMA par la Pologne et la Croatie, présentes dans les deux enquêtes : 23 à 26. Moyenne des axes : 21.",
  ),
  axes: {
    digitalisation: est(28, 20, 35, "31 % des entreprises avaient leur propre site web en 2019 (HCP ; France 70 %). 63 % ont un site ou une page sur les réseaux sociaux, 24 % acceptent les paiements numériques (Enterprise Survey 2023)."),
    infrastructure: est(21, 15, 28, "31 % des établissements utilisent un logiciel spécialisé et 8 % un ERP (FAT 2024) ; 20 % stockent leurs fichiers chez un prestataire externe (HCP 2019)."),
    data: est(23, 15, 30, "Suivi des indicateurs de performance : 15,6 sur 100, moitié de la moyenne Moyen-Orient et Afrique du Nord (Enterprise Survey 2023) ; 16 % ont un logiciel de gestion de la relation client (HCP 2019)."),
    ia: est(10, 5, 15, "Aucune entreprise utilisatrice d'IA parmi les 95 entreprises innovantes interrogées en 2023 (Banque mondiale) ; UE : 19 sur 100 en moyenne, 17 pour les entreprises de 0 à 9 salariés (JRC)."),
    competences: est(24, 17, 30, "8,8 % des entreprises offrent une formation formelle, contre 17,5 % en Moyen-Orient et Afrique du Nord (Enterprise Survey 2023) ; 86 % n'ont recruté aucun spécialiste TIC entre 2016 et 2018 (HCP)."),
  },
  sources: [WB_FAT, WB_ES, WB_AI, HCP],
};

/** Repère Maroc d'un secteur : repère Maroc global + décalage uniforme, fourchette élargie à ±10 (aucune moyenne sectorielle publiée). */
function marocSector(offset: number, note: string, extra: Source[] = []): BenchmarkSet {
  const make = (v: BenchmarkValue): BenchmarkValue => {
    const value = clamp(v.value + offset);
    return est(value, clamp(value - 10), clamp(value + 10), note);
  };
  const axes = Object.fromEntries((Object.keys(MAROC_ALL.axes) as AxisId[]).map((a) => [a, make(MAROC_ALL.axes[a])])) as Record<AxisId, BenchmarkValue>;
  return { global: make(MAROC_ALL.global), axes, sources: uniq([...MAROC_ALL.sources, ...extra]) };
}

const MA_NONE = "Aucune donnée marocaine publiée pour ce secteur : repère Maroc global, fourchette élargie à ±10.";

export const ZONES: ZoneBenchmarks[] = [
  {
    zone: "maroc",
    short: "Maroc",
    all: MAROC_ALL,
    sectors: {
      sante: marocSector(
        0,
        "Aucune moyenne sectorielle comparable : repère Maroc global, fourchette ±10. Plus de 60 % des spécialistes et environ 30 % des généralistes ont un dossier patient informatisé (enquête d'éditeur), sans point de comparaison avec les autres secteurs.",
        [SANTE_MA],
      ),
      liberal: marocSector(0, MA_NONE),
      industrie: marocSector(
        0,
        "Sources contradictoires : automobile et habillement au-dessus de la moyenne, sidérurgie, agroalimentaire et cuir en dessous (FAT 2024) ; électrique et électronique très au-dessus, chimie et agroalimentaire légèrement au-dessus (HCP 2019). Repère Maroc global, fourchette ±10.",
      ),
      logistique: marocSector(0, MA_NONE),
      agro: marocSector(
        0,
        "Sources contradictoires : agroalimentaire sous la médiane (FAT 2024), légèrement au-dessus de la moyenne (HCP 2019). Repère Maroc global, fourchette ±10.",
      ),
      btp: marocSector(
        -3,
        "−3 points sur chaque axe : la construction a l'écart le plus défavorable de l'indice d'intégration des TIC, plus de 7 points sous la moyenne de 100 (HCP 2019). La source ne dit pas sur quel axe porte l'écart.",
      ),
      hotellerie: marocSector(
        3,
        "+3 points sur chaque axe : l'hébergement fait partie des secteurs au-dessus de la moyenne de sophistication technologique (FAT 2024). Une seule source ; elle ne dit pas sur quel axe porte l'écart.",
      ),
      retail: marocSector(
        -3,
        "−3 points sur chaque axe : le commerce est sous la médiane de sophistication technologique (FAT 2024) et sous la moyenne d'intégration des TIC (HCP 2019). Aucune des deux sources ne dit sur quel axe porte l'écart.",
      ),
      services: marocSector(
        0,
        "Sources contradictoires : autres services au-dessus de la moyenne (FAT 2024), services non financiers en dessous (HCP 2019). Repère Maroc global, fourchette ±10.",
      ),
      autre: marocSector(0, MA_NONE),
    },
    sectorPending: "Aucune étude marocaine publiée par secteur : repère calculé dès 30 réponses Blackwire du secteur, ou à la sortie de l'étude GIZ sur les TPME.",
  },
  {
    zone: "ue",
    short: "UE",
    all: UE_ALL,
    sectors: {
      sante: ueSector(lu(40, "Santé humaine et action sociale (NACE Q) : 39,5 sur 100, environ 170 évaluations (JRC, figures 30 et 31, lu sur le graphique).")),
      liberal: ueSector(
        lu(41, "Activités spécialisées, scientifiques et techniques (NACE M) : 41 sur 100, environ 940 évaluations (JRC, figures 30 et 31, lu sur le graphique)."),
        [EUROSTAT_AI, EUROSTAT_DII],
        { ia: "30,5 % des entreprises de ce secteur utilisent l'IA, contre 13,5 % en moyenne (Eurostat 2024) : écart non convertible en points." },
      ),
      industrie: ueSector(
        lu(43, "Industrie manufacturière (NACE C) : 43 sur 100, 1 640 évaluations (JRC, figures 30 et 31, lu sur le graphique)."),
        [EUROSTAT_DII],
      ),
      logistique: ueSector(lu(37.5, "Transport et entreposage (NACE H) : 37,5 sur 100, environ 150 évaluations (JRC, figures 30 et 31, lu sur le graphique).")),
      agro: ueSector(
        est(43, 35, 45, "Le JRC ne publie que l'agriculture (NACE A, 25,5), un autre métier : repère de l'industrie manufacturière (NACE C, 43), dont relève la transformation alimentaire."),
      ),
      btp: ueSector(lu(35.6, "Construction (NACE F) : 35,6 sur 100, environ 300 évaluations (JRC, figures 30 et 31, lu sur le graphique) ; l'immobilier n'est pas publié.")),
      hotellerie: ueSector(lu(35.7, "Hébergement et restauration (NACE I) : 35,7 sur 100, environ 140 évaluations (JRC, figures 30 et 31, lu sur le graphique).")),
      retail: ueSector(lu(39, "Commerce de gros et de détail (NACE G) : 39 sur 100, environ 800 évaluations (JRC, figures 30 et 31, lu sur le graphique).")),
      services: ueSector(lu(37.3, "Services administratifs et de soutien (NACE N) : 37,3 sur 100, environ 200 évaluations (JRC, figures 30 et 31, lu sur le graphique).")),
      autre: ueSector(lu(40, "Moyenne de toutes les PME évaluées (JRC, tableau 2).")),
    },
    sectorPending: "Moyennes sectorielles publiées par le JRC (figures 30 et 31 du rapport EUR 40272).",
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
