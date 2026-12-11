/**
 * Périmètre du diagnostic : toute l'entreprise, ou un département précis.
 * Le périmètre ne change ni le score ni la pondération (portés par le secteur) :
 * il change la manière dont les questions, les résultats et les e-mails s'énoncent.
 */

export type ScopeType = "entreprise" | "departement";

export interface Scope {
  type: ScopeType;
  /** Nom du département (vide pour toute l'entreprise). */
  name: string;
}

export const DEFAULT_SCOPE: Scope = { type: "entreprise", name: "" };

export const DEPARTEMENT_NAME_MAX = 60;

/** Valide un périmètre brut (JSON non fiable). Renvoie null si inexploitable. */
export function parseScope(input: unknown): { ok: true; value: Scope } | { ok: false; error: string } {
  if (input === undefined || input === null) return { ok: true, value: DEFAULT_SCOPE };
  if (typeof input !== "object") return { ok: false, error: "Périmètre inconnu." };
  const raw = input as Record<string, unknown>;
  if (raw.type === "entreprise") return { ok: true, value: DEFAULT_SCOPE };
  if (raw.type !== "departement") return { ok: false, error: "Choisissez un périmètre." };
  const name = String(raw.name ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (name.length < 2 || name.length > DEPARTEMENT_NAME_MAX) {
    return { ok: false, error: `Indiquez le nom du département (2 à ${DEPARTEMENT_NAME_MAX} caractères).` };
  }
  return { ok: true, value: { type: "departement", name } };
}

export function scopeLabel(scope: Scope): string {
  return scope.type === "departement" ? `Département « ${scope.name} »` : "Toute l'entreprise";
}

/** Remplace les formulations « votre organisation » par le périmètre choisi. */
export function adaptText(text: string, scope: Scope): string {
  if (scope.type !== "departement") return text;
  const d = `département « ${scope.name} »`;
  const pairs: [RegExp, string][] = [
    [/Votre organisation/g, `Votre ${d}`],
    [/votre organisation/g, `votre ${d}`],
    [/de l'organisation/g, `du ${d}`],
    [/dans l'organisation/g, `dans le ${d}`],
    [/par l'organisation/g, `par le ${d}`],
    [/l'organisation/g, `le ${d}`],
  ];
  return pairs.reduce((t, [re, to]) => t.replace(re, to), text);
}

/**
 * Énoncé d'une question selon le périmètre. Une question peut fournir une version dédiée
 * au département (`promptDepartement`) quand la grammaire l'exige (accord du verbe).
 */
export function adaptPrompt(q: { prompt: string; promptDepartement?: string }, scope: Scope): string {
  if (scope.type === "departement" && q.promptDepartement) {
    return q.promptDepartement.replace(/\{departement\}/g, `« ${scope.name} »`);
  }
  return adaptText(q.prompt, scope);
}
