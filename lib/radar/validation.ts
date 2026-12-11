/**
 * Validation de la soumission du radar (client et serveur).
 * Le serveur ne fait jamais confiance au score calculé par le navigateur : il ne garde
 * que les réponses brutes, les valide ici, puis recalcule le score avec scoring.ts.
 */
import { COMPANY_SIZES, QUESTIONS, ROLES, SECTORS } from "./framework.ts";
import { isLevel, type Answers } from "./scoring.ts";
import { DEFAULT_SCOPE, parseScope, type Scope } from "./scope.ts";

export type RdvMode = "visio" | "presentiel" | "indifferent";

export interface Lead {
  name: string;
  email: string;
  phone: string;
  role: string;
  rdvMode: RdvMode;
  /** Informations particulières, facultatives (1 000 caractères au plus). */
  notes: string;
  consent: boolean;
}

/** Longueur maximale des informations particulières. */
export const NOTES_MAX = 1000;

/** Longueur maximale de la précision du secteur « Autre ». */
export const SECTOR_OTHER_MAX = 60;

/** Précision obligatoire quand le secteur est « Autre » ; vide sinon. */
export function parseSectorOther(sectorId: string, raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (sectorId !== "autre") return { ok: true, value: "" };
  const value = String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (value.length < 2 || value.length > SECTOR_OTHER_MAX) {
    return { ok: false, error: `Précisez votre secteur (2 à ${SECTOR_OTHER_MAX} caractères).` };
  }
  return { ok: true, value };
}

/** Libellé du secteur, avec la précision saisie pour « Autre ». */
export function sectorDisplayLabel(label: string, sectorId: string, sectorOther: string): string {
  return sectorId === "autre" && sectorOther ? `Autre : ${sectorOther}` : label;
}

export interface Submission {
  sectorId: string;
  /** Précision saisie quand le secteur est « Autre » (vide sinon). */
  sectorOther: string;
  sizeId: string;
  scope: Scope;
  answers: Answers;
  lead: Lead;
}

export type FieldErrors = Partial<Record<keyof Lead | "sectorId" | "sectorOther" | "sizeId" | "scope" | "answers", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Accepte les formats marocains (06…, +212 6…) et internationaux : 8 à 15 chiffres. */
export function normalizePhone(raw: string): string {
  return raw.replace(/[\s().-]/g, "");
}

export function isValidPhone(raw: string): boolean {
  return /^\+?\d{8,15}$/.test(normalizePhone(raw));
}

export function validateLead(lead: Partial<Lead>): FieldErrors {
  const errors: FieldErrors = {};
  const name = (lead.name ?? "").trim();
  if (name.length < 2 || name.length > 80) errors.name = "Indiquez votre nom (2 à 80 caractères).";
  if (!EMAIL_RE.test((lead.email ?? "").trim()) || (lead.email ?? "").length > 120)
    errors.email = "Indiquez une adresse e-mail valide.";
  if (!isValidPhone(lead.phone ?? "")) errors.phone = "Indiquez un numéro valide, par exemple 06 12 34 56 78 ou +212 6 12 34 56 78.";
  if (!ROLES.includes((lead.role ?? "") as (typeof ROLES)[number])) errors.role = "Choisissez votre fonction.";
  if (!["visio", "presentiel", "indifferent"].includes(lead.rdvMode ?? "")) errors.rdvMode = "Choisissez un format de rendez-vous.";
  if ((lead.notes ?? "").trim().length > NOTES_MAX) errors.notes = `Ce texte dépasse ${NOTES_MAX} caractères.`;
  if (lead.consent !== true) errors.consent = "Votre accord est nécessaire pour recevoir vos résultats et être rappelé.";
  return errors;
}

/** Valide une soumission brute (JSON non fiable). Renvoie la soumission nettoyée ou les erreurs. */
export function parseSubmission(input: unknown): { ok: true; value: Submission } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;

  const sectorId = String(raw.sectorId ?? "");
  if (!SECTORS.some((s) => s.id === sectorId)) errors.sectorId = "Secteur inconnu.";
  const otherRes = parseSectorOther(sectorId, raw.sectorOther);
  const sectorOther = otherRes.ok ? otherRes.value : "";
  if (!otherRes.ok) errors.sectorOther = otherRes.error;

  const sizeId = String(raw.sizeId ?? "");
  if (!COMPANY_SIZES.some((s) => s.id === sizeId)) errors.sizeId = "Taille d'organisation inconnue.";

  // Sans périmètre explicite (sessions antérieures), le diagnostic porte sur toute l'entreprise.
  const scopeRes = parseScope(raw.scope);
  const scope: Scope = scopeRes.ok ? scopeRes.value : DEFAULT_SCOPE;
  if (!scopeRes.ok) errors.scope = scopeRes.error;

  const rawAnswers = (typeof raw.answers === "object" && raw.answers !== null ? raw.answers : {}) as Record<string, unknown>;
  const answers: Answers = {};
  for (const q of QUESTIONS) {
    const v = rawAnswers[q.id];
    if (isLevel(v)) answers[q.id] = v;
  }
  if (Object.keys(answers).length !== QUESTIONS.length) errors.answers = "Le questionnaire est incomplet.";

  const rawLead = (typeof raw.lead === "object" && raw.lead !== null ? raw.lead : {}) as Record<string, unknown>;
  const lead: Lead = {
    name: String(rawLead.name ?? "").trim(),
    email: String(rawLead.email ?? "").trim().toLowerCase(),
    phone: normalizePhone(String(rawLead.phone ?? "")),
    role: String(rawLead.role ?? ""),
    rdvMode: String(rawLead.rdvMode ?? "") as RdvMode,
    notes: String(rawLead.notes ?? "").trim(),
    consent: rawLead.consent === true,
  };
  Object.assign(errors, validateLead(lead));

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { sectorId, sectorOther, sizeId, scope, answers, lead } };
}
