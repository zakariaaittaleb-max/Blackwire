/**
 * Espace administrateur : lecture des leads stockés dans Supabase.
 *
 * Le site ne détient que la clé publique. L'accès repose sur des fonctions Supabase
 * (voir supabase/migrations/20261211160000_blackwire_admin_access.sql) qui vérifient
 * l'identifiant, le mot de passe (bcrypt) et un jeton de session. Rien ici ne modifie un lead.
 * Ce module n'est importé que côté serveur (pages /admin et routes /api/admin).
 */
import { AXES, COMPANY_SIZES, QUESTIONS, SECTORS, type AxisId } from "../radar/framework.ts";

export const ADMIN_COOKIE = "bw_admin";
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

// Valeurs publiques par conception (clé « publishable »), comme dans lib/leads.
const SUPABASE_URL = "https://mzqleykmqbotbmwbgfpb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_P_7no3R1V7BmqgBPZYbRag_EpUTwAHy";

export interface Lead {
  id: string;
  created_at: string;
  last_contact_at: string | null;
  source: "radar" | "contact";
  name: string;
  email: string;
  phone: string | null;
  role: string | null;
  rdv_mode: "visio" | "presentiel" | "indifferent" | null;
  sector_id: string | null;
  /** Secteur saisi en clair quand le répondant a choisi « Autre ». */
  sector_other?: string | null;
  /** Périmètre évalué : toute l'entreprise ou un département. */
  scope_type?: "entreprise" | "departement" | null;
  scope_name?: string | null;
  size_id: string | null;
  subject: string | null;
  message: string | null;
  answers: Record<string, number> | null;
  global_score: number | null;
  global_level: number | null;
  axis_scores: Partial<Record<AxisId, number>> | null;
  roadmap: unknown;
  framework_version: string | null;
  consent: boolean;
  email_delivered: boolean | null;
  odoo_lead_id: number | null;
  odoo_error: string | null;
  status: string;
}

export class Unauthorized extends Error {}

/**
 * Redirection 303 avec une adresse relative : le navigateur reste sur le domaine qu'il utilise
 * (le cookie de session y est attaché), quel que soit l'hôte vu par le serveur.
 */
export function seeOther(path: string): Response {
  return new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}

/**
 * Lit le corps JSON d'une requête de l'admin. Refuse ce qui ne vient pas d'une page du même site :
 * un formulaire d'un autre site ne peut pas envoyer de JSON sans autorisation (CORS).
 */
export async function readAdminJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return null;
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return null;
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const url = (process.env.SUPABASE_URL || SUPABASE_URL).replace(/\/+$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY;
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const code = body && typeof body === "object" ? (body as { code?: string }).code : undefined;
    if (code === "28000") throw new Unauthorized();
    throw new Error(`Supabase ${fn} : HTTP ${res.status}`);
  }
  return body as T;
}

/** Renvoie un jeton de session, ou null si l'accès est refusé (ou bloqué après trop d'essais). */
export async function adminLogin(user: string, password: string): Promise<string | null> {
  const token = await rpc<string | null>("blackwire_admin_login", { p_user: user, p_password: password });
  return typeof token === "string" && token.length >= 32 ? token : null;
}

export async function adminLogout(token: string): Promise<void> {
  await rpc("blackwire_admin_logout", { p_token: token });
}

export async function adminLeads(token: string | undefined): Promise<{ user: string; leads: Lead[] }> {
  if (!token) throw new Unauthorized();
  return rpc<{ user: string; leads: Lead[] }>("blackwire_admin_leads", { p_token: token });
}

export interface SectorReference {
  sector_id: string;
  digitalisation: number;
  infrastructure: number;
  data: number;
  ia: number;
  competences: number;
  source: string;
  updated_at: string;
  updated_by: string;
}

export interface DashboardData {
  user: string;
  leads: Lead[];
  /** Identifiants des leads retirés des statistiques. */
  excluded: string[];
  /** Repères « recherche » par secteur. */
  references: SectorReference[];
  /** Alertes de nouveau lead ; null si indisponibles. */
  notifications: NotificationSettings | null;
}

export async function adminDashboard(token: string | undefined): Promise<DashboardData> {
  if (!token) throw new Unauthorized();
  const [d, notifications] = await Promise.all([rpc<DashboardData>("blackwire_admin_dashboard", { p_token: token }), adminNotifications(token)]);
  return {
    notifications,
    user: d.user,
    leads: d.leads ?? [],
    excluded: d.excluded ?? [],
    references: (d.references ?? []).map((r) => ({
      ...r,
      digitalisation: Number(r.digitalisation),
      infrastructure: Number(r.infrastructure),
      data: Number(r.data),
      ia: Number(r.ia),
      competences: Number(r.competences),
    })),
  };
}

/** Alertes envoyées à chaque nouveau lead (voir supabase/migrations/20261221100000_blackwire_lead_notifications.sql). */
export interface NotificationSettings {
  push_enabled: boolean;
  /** Rubrique ntfy, secrète : l'application ntfy du téléphone s'y abonne. */
  push_topic: string;
  email_enabled: boolean;
  email_to: string;
}

export const NO_NOTIFICATIONS: NotificationSettings = { push_enabled: false, push_topic: "", email_enabled: false, email_to: "" };
export const NTFY_TOPIC_RE = /^[A-Za-z0-9_-]{8,64}$/;
const NOTIFY_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Message d'erreur si les réglages sont inexploitables, sinon null. */
export function notificationError(s: NotificationSettings): string | null {
  if (s.push_enabled && !NTFY_TOPIC_RE.test(s.push_topic)) return "La rubrique doit faire 8 à 64 caractères : lettres, chiffres, tiret ou tiret bas.";
  if (s.email_enabled && !NOTIFY_EMAIL_RE.test(s.email_to)) return "L'adresse e-mail d'alerte est invalide.";
  return null;
}

function toNotificationSettings(d: Partial<NotificationSettings> | null): NotificationSettings {
  return {
    push_enabled: d?.push_enabled === true,
    push_topic: typeof d?.push_topic === "string" ? d.push_topic : "",
    email_enabled: d?.email_enabled === true,
    email_to: typeof d?.email_to === "string" ? d.email_to : "",
  };
}

/** Réglages d'alerte ; null si la lecture échoue (ex. migration non appliquée), sans bloquer le reste de l'admin. */
export async function adminNotifications(token: string): Promise<NotificationSettings | null> {
  try {
    return toNotificationSettings(await rpc<Partial<NotificationSettings>>("blackwire_admin_notifications", { p_token: token }));
  } catch (e) {
    if (e instanceof Unauthorized) throw e;
    console.error("[admin] alertes :", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function adminSetNotifications(token: string, s: NotificationSettings): Promise<NotificationSettings> {
  return toNotificationSettings(await rpc<Partial<NotificationSettings>>("blackwire_admin_set_notifications", { p_token: token, p_settings: s }));
}

/** Demande à l'Edge Function d'envoyer une alerte de test avec les réglages enregistrés. */
export async function adminSendTestAlert(token: string): Promise<{ ok: boolean; noChannel: boolean }> {
  const url = (process.env.SUPABASE_URL || SUPABASE_URL).replace(/\/+$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY;
  const res = await fetch(`${url}/functions/v1/blackwire-lead`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify({ action: "test_alert", token }),
    signal: AbortSignal.timeout(25000),
    cache: "no-store",
  });
  if (res.status === 401) throw new Unauthorized();
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  return { ok: res.ok, noChannel: body?.error === "no_channel" };
}

export const LEAD_STATUSES = ["nouveau", "rappele", "rdv", "client", "perdu"] as const;

/** Supprime définitivement des leads ; renvoie le nombre supprimé. */
export async function adminDeleteLeads(token: string, ids: string[]): Promise<number> {
  return Number(await rpc<number>("blackwire_admin_delete_leads", { p_token: token, p_ids: ids }));
}

export async function adminSetStatus(token: string, ids: string[], status: string): Promise<number> {
  return Number(await rpc<number>("blackwire_admin_set_status", { p_token: token, p_ids: ids, p_status: status }));
}

export async function adminSetExcluded(token: string, ids: string[], excluded: boolean): Promise<number> {
  return Number(await rpc<number>("blackwire_admin_set_excluded", { p_token: token, p_ids: ids, p_excluded: excluded }));
}

export async function adminSetReference(
  token: string,
  sectorId: string,
  values: Record<AxisId, number>,
  source: string,
): Promise<boolean> {
  return (await rpc<boolean>("blackwire_admin_set_reference", { p_token: token, p_sector: sectorId, p_values: values, p_source: source })) === true;
}

export async function adminChangePassword(token: string, oldPassword: string, newPassword: string): Promise<boolean> {
  return (await rpc<boolean>("blackwire_admin_change_password", { p_token: token, p_old: oldPassword, p_new: newPassword })) === true;
}

/* ───────────────────────── Libellés ───────────────────────── */

export const sectorLabel = (id: string | null) => (id ? (SECTORS.find((s) => s.id === id)?.label ?? id) : "");
export const sizeLabel = (id: string | null) => (id ? (COMPANY_SIZES.find((s) => s.id === id)?.label ?? id) : "");
export const LEVEL_NAMES = ["Initial", "Géré", "Défini", "Mesuré", "Optimisé"];
export const levelLabel = (level: number | null) => (level && level >= 1 && level <= 5 ? LEVEL_NAMES[level - 1] : "");
export const RDV_LABELS: Record<string, string> = { visio: "Visio", presentiel: "Présentiel", indifferent: "Indifférent" };
export const STATUS_LABELS: Record<string, string> = { nouveau: "Nouveau", rappele: "Rappelé", rdv: "RDV", client: "Client", perdu: "Perdu" };

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-MA", {
    timeZone: "Africa/Casablanca",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Nombre de leads reçus sur les `days` derniers jours. */
export function countSince(leads: Lead[], days: number, now = Date.now()): number {
  const since = now - days * 24 * 3600 * 1000;
  return leads.filter((l) => new Date(l.created_at).getTime() >= since).length;
}

/** Éléments de la feuille de route enregistrée (titres seulement), quelle que soit sa forme exacte. */
export function roadmapTitles(roadmap: unknown): string[] {
  if (!Array.isArray(roadmap)) return [];
  return roadmap
    .map((r) => (r && typeof r === "object" ? (r as { title?: unknown; horizon?: unknown }) : null))
    .filter((r): r is { title?: unknown; horizon?: unknown } => !!r && typeof r.title === "string")
    .map((r) => (typeof r.horizon === "string" ? `${r.title} (${r.horizon})` : String(r.title)));
}

/* ───────────────────────── Synthèse par secteur ───────────────────────── */

export interface SectorSynthesis {
  id: string;
  label: string;
  n: number;
  globalMean: number | null;
  globalMedian: number | null;
  globalMin: number | null;
  globalMax: number | null;
  /** Moyenne par axe, sur les diagnostics qui ont cet axe. */
  axes: { id: AxisId; name: string; short: string; mean: number | null }[];
  /** Répartition par niveau de maturité global (index 0 = Initial). */
  levels: number[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? round1(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return round1(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

function synthesize(id: string, label: string, diagnostics: Lead[]): SectorSynthesis {
  const globals = diagnostics.map((d) => Number(d.global_score)).filter(Number.isFinite);
  const levels = [0, 0, 0, 0, 0];
  for (const d of diagnostics) if (d.global_level && d.global_level >= 1 && d.global_level <= 5) levels[d.global_level - 1]++;
  return {
    id,
    label,
    n: diagnostics.length,
    globalMean: mean(globals),
    globalMedian: median(globals),
    globalMin: globals.length ? Math.min(...globals) : null,
    globalMax: globals.length ? Math.max(...globals) : null,
    axes: AXES.map((a) => ({
      id: a.id,
      name: a.name,
      short: a.short,
      mean: mean(diagnostics.map((d) => Number(d.axis_scores?.[a.id])).filter(Number.isFinite)),
    })),
    levels,
  };
}

/** Synthèse de tous les diagnostics Radar, puis de chaque secteur (les secteurs vides sont omis). */
export function sectorSyntheses(leads: Lead[]): { all: SectorSynthesis; sectors: SectorSynthesis[] } {
  const diagnostics = leads.filter((l) => l.source === "radar" && l.global_score !== null);
  const known = new Set(SECTORS.map((s) => s.id));
  const sectors = SECTORS.map((s) => synthesize(s.id, s.label, diagnostics.filter((d) => d.sector_id === s.id)));
  const others = diagnostics.filter((d) => !known.has(d.sector_id ?? ""));
  if (others.length) sectors.push(synthesize("inconnu", "Secteur non renseigné", others));
  return { all: synthesize("tous", "Tous secteurs", diagnostics), sectors: sectors.filter((s) => s.n > 0) };
}

/** Colonnes des réponses, dans l'ordre du référentiel. */
export const ANSWER_COLUMNS = QUESTIONS.map((q) => ({ id: q.id, axis: q.axis, criterion: q.criterion }));
