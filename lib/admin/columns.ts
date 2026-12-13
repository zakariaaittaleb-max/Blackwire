/**
 * Colonnes de la base des leads : une seule définition pour la grille de l'admin
 * et pour l'export Excel, afin que les deux montrent exactement la même chose.
 */
import { AXES, COMPANY_SIZES, QUESTIONS, ROLES, SECTORS } from "../radar/framework.ts";
import {
  LEVEL_NAMES,
  RDV_LABELS,
  STATUS_LABELS,
  formatDate,
  levelLabel,
  roadmapTitles,
  sectorLabel,
  sizeLabel,
  type Lead,
} from "./data.ts";

export type ColumnType = "text" | "number" | "date" | "enum";
export type CellValue = string | number | null;

export interface Column {
  id: string;
  label: string;
  group: "Lead" | "Diagnostic" | "Suivi" | "Réponses";
  type: ColumnType;
  width: number;
  /** Masquée tant que l'utilisateur ne l'affiche pas. */
  hidden?: boolean;
  /** Valeur brute : tri, filtre et export. */
  value: (l: Lead, ctx: { excluded: ReadonlySet<string> }) => CellValue;
  /** Texte affiché (par défaut : la valeur). */
  text?: (l: Lead, ctx: { excluded: ReadonlySet<string> }) => string;
  /** Valeurs possibles d'une colonne « enum » (filtre par cases à cocher). */
  options?: { value: string; label: string }[];
}

const isDiagnostic = (l: Lead) => l.source === "radar" && l.global_score !== null;

const opt = (entries: [string, string][]) => entries.map(([value, label]) => ({ value, label }));

export const COLUMNS: Column[] = [
  {
    id: "included",
    label: "Dans les stats",
    group: "Suivi",
    type: "enum",
    width: 120,
    // Seuls les diagnostics Radar complets entrent dans les statistiques.
    value: (l, c) => (!isDiagnostic(l) ? null : c.excluded.has(l.id) ? "non" : "oui"),
    text: (l, c) => (!isDiagnostic(l) ? "Hors radar" : c.excluded.has(l.id) ? "Exclu" : "Inclus"),
    options: opt([
      ["oui", "Inclus"],
      ["non", "Exclu"],
    ]),
  },
  { id: "created_at", label: "Date", group: "Lead", type: "date", width: 150, value: (l) => l.created_at, text: (l) => formatDate(l.created_at) },
  {
    id: "source",
    label: "Source",
    group: "Lead",
    type: "enum",
    width: 100,
    value: (l) => l.source,
    text: (l) => (l.source === "radar" ? "Radar" : "Contact"),
    options: opt([
      ["radar", "Radar"],
      ["contact", "Contact"],
    ]),
  },
  { id: "name", label: "Nom", group: "Lead", type: "text", width: 180, value: (l) => l.name },
  { id: "email", label: "E-mail", group: "Lead", type: "text", width: 220, value: (l) => l.email },
  { id: "phone", label: "Téléphone", group: "Lead", type: "text", width: 140, value: (l) => l.phone },
  {
    id: "role",
    label: "Fonction",
    group: "Lead",
    type: "enum",
    width: 170,
    value: (l) => l.role,
    options: ROLES.map((r) => ({ value: r, label: r })),
  },
  {
    id: "sector",
    label: "Secteur",
    group: "Lead",
    type: "enum",
    width: 200,
    value: (l) => l.sector_id,
    text: (l) => sectorLabel(l.sector_id),
    options: SECTORS.map((s) => ({ value: s.id, label: s.label })),
  },
  { id: "sector_other", label: "Secteur (précision)", group: "Lead", type: "text", width: 170, value: (l) => l.sector_other ?? null },
  {
    id: "scope",
    label: "Périmètre",
    group: "Diagnostic",
    type: "text",
    width: 180,
    hidden: true,
    value: (l) => (l.scope_type === "departement" ? `Département ${l.scope_name ?? ""}`.trim() : l.scope_type === "entreprise" ? "Toute l'entreprise" : null),
  },
  {
    id: "size",
    label: "Taille",
    group: "Lead",
    type: "enum",
    width: 150,
    value: (l) => l.size_id,
    text: (l) => sizeLabel(l.size_id),
    options: COMPANY_SIZES.map((s) => ({ value: s.id, label: s.label })),
  },
  {
    id: "global_score",
    label: "Score global",
    group: "Diagnostic",
    type: "number",
    width: 110,
    value: (l) => (l.global_score === null ? null : Number(l.global_score)),
  },
  {
    id: "global_level",
    label: "Niveau",
    group: "Diagnostic",
    type: "enum",
    width: 120,
    value: (l) => (l.global_level === null ? null : String(l.global_level)),
    text: (l) => levelLabel(l.global_level),
    options: LEVEL_NAMES.map((n, i) => ({ value: String(i + 1), label: `${i + 1} · ${n}` })),
  },
  ...AXES.map<Column>((a) => ({
    id: `axis_${a.id}`,
    label: a.short,
    group: "Diagnostic",
    type: "number",
    width: 95,
    value: (l) => {
      const v = l.axis_scores?.[a.id];
      return typeof v === "number" ? v : null;
    },
  })),
  {
    id: "status",
    label: "Statut",
    group: "Suivi",
    type: "enum",
    width: 110,
    value: (l) => l.status,
    text: (l) => STATUS_LABELS[l.status] ?? l.status,
    options: Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
  },
  {
    id: "rdv_mode",
    label: "Rendez-vous",
    group: "Suivi",
    type: "enum",
    width: 120,
    value: (l) => l.rdv_mode,
    text: (l) => (l.rdv_mode ? RDV_LABELS[l.rdv_mode] : ""),
    options: Object.entries(RDV_LABELS).map(([value, label]) => ({ value, label })),
  },
  { id: "subject", label: "Objet", group: "Lead", type: "text", width: 180, hidden: true, value: (l) => l.subject },
  { id: "message", label: "Message", group: "Lead", type: "text", width: 260, hidden: true, value: (l) => l.message },
  {
    id: "roadmap",
    label: "Feuille de route",
    group: "Diagnostic",
    type: "text",
    width: 280,
    hidden: true,
    value: (l) => roadmapTitles(l.roadmap).join(" | ") || null,
  },
  { id: "odoo_lead_id", label: "Piste Odoo", group: "Suivi", type: "number", width: 100, hidden: true, value: (l) => l.odoo_lead_id },
  {
    id: "email_delivered",
    label: "E-mail envoyé",
    group: "Suivi",
    type: "enum",
    width: 120,
    hidden: true,
    value: (l) => (l.email_delivered === null ? null : l.email_delivered ? "oui" : "non"),
    text: (l) => (l.email_delivered === null ? "" : l.email_delivered ? "Oui" : "Non"),
    options: opt([
      ["oui", "Oui"],
      ["non", "Non"],
    ]),
  },
  {
    id: "consent",
    label: "Consentement",
    group: "Suivi",
    type: "enum",
    width: 120,
    hidden: true,
    value: (l) => (l.consent ? "oui" : "non"),
    text: (l) => (l.consent ? "Oui" : "Non"),
    options: opt([
      ["oui", "Oui"],
      ["non", "Non"],
    ]),
  },
  { id: "framework_version", label: "Version référentiel", group: "Suivi", type: "text", width: 120, hidden: true, value: (l) => l.framework_version },
  ...QUESTIONS.map<Column>((q) => ({
    id: `q_${q.id}`,
    label: `${q.id} · ${q.criterion}`,
    group: "Réponses",
    type: "number",
    width: 150,
    hidden: true,
    value: (l) => l.answers?.[q.id] ?? null,
  })),
];

export const COLUMN_BY_ID = new Map(COLUMNS.map((c) => [c.id, c]));

export function cellText(col: Column, l: Lead, ctx: { excluded: ReadonlySet<string> }): string {
  if (col.text) return col.text(l, ctx);
  const v = col.value(l, ctx);
  if (v === null || v === undefined) return "";
  return typeof v === "number" ? String(Math.round(v * 10) / 10) : v;
}

/* ───────────────────────── Filtres par colonne ───────────────────────── */

export type ColumnFilter =
  | { type: "text"; contains: string }
  | { type: "number"; min: string; max: string }
  | { type: "date"; from: string; to: string }
  | { type: "enum"; values: string[] };

export function matchesFilter(col: Column, l: Lead, f: ColumnFilter, ctx: { excluded: ReadonlySet<string> }): boolean {
  const v = col.value(l, ctx);
  switch (f.type) {
    case "text": {
      const q = f.contains.trim().toLowerCase();
      return !q || cellText(col, l, ctx).toLowerCase().includes(q);
    }
    case "number": {
      if (f.min === "" && f.max === "") return true;
      if (typeof v !== "number") return false;
      return (f.min === "" || v >= Number(f.min)) && (f.max === "" || v <= Number(f.max));
    }
    case "date": {
      const d = typeof v === "string" ? v.slice(0, 10) : "";
      return (!f.from || d >= f.from) && (!f.to || d <= f.to);
    }
    case "enum":
      return !f.values.length || f.values.includes(v === null ? "" : String(v));
  }
}

export function isActiveFilter(f: ColumnFilter | undefined): boolean {
  if (!f) return false;
  switch (f.type) {
    case "text":
      return f.contains.trim() !== "";
    case "number":
      return f.min !== "" || f.max !== "";
    case "date":
      return f.from !== "" || f.to !== "";
    case "enum":
      return f.values.length > 0;
  }
}

export function compareValues(a: CellValue, b: CellValue): number {
  if (a === b) return 0;
  if (a === null || a === "") return 1; // les vides toujours en fin de liste
  if (b === null || b === "") return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "fr", { sensitivity: "base", numeric: true });
}
