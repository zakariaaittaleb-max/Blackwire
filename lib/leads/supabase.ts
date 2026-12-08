/**
 * Enregistrement des leads dans Supabase (schéma privé `blackwire`).
 * La table n'est lisible par aucune clé publique : le site écrit uniquement par deux
 * fonctions RPC réservées à la clé secrète (service_role), appelées depuis le serveur.
 * À n'importer que depuis les routes API : la clé ne doit jamais partir dans le navigateur.
 */

export interface LeadRow {
  source: "radar" | "contact";
  name: string;
  email: string;
  phone?: string | null;
  role?: string | null;
  rdv_mode?: string | null;
  sector_id?: string | null;
  size_id?: string | null;
  subject?: string | null;
  message?: string | null;
  answers?: unknown;
  global_score?: number | null;
  global_level?: number | null;
  axis_scores?: unknown;
  roadmap?: unknown;
  framework_version?: string | null;
  consent: boolean;
}

const TIMEOUT_MS = 8000;

function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  return url && key ? { url, key } : null;
}

export const supabaseConfigured = () => config() !== null;

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const cfg = config();
  if (!cfg) throw new Error("Supabase non configuré (SUPABASE_URL, SUPABASE_SECRET_KEY).");
  const headers: Record<string, string> = { "Content-Type": "application/json", apikey: cfg.key };
  // Les anciennes clés service_role sont des JWT : elles doivent aussi aller dans Authorization.
  if (cfg.key.startsWith("eyJ")) headers.Authorization = `Bearer ${cfg.key}`;
  const res = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers,
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase ${fn} : HTTP ${res.status} ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}

/** Insère le lead et renvoie son identifiant. */
export function insertLead(row: LeadRow): Promise<string> {
  return rpc<string>("blackwire_record_lead", { p: row });
}

/** Note le résultat des envois (e-mail, Odoo) sur le lead. */
export function updateLeadSync(id: string, sync: { emailDelivered: boolean; odooLeadId: number | null; odooError: string | null }) {
  return rpc<null>("blackwire_update_lead_sync", {
    p_id: id,
    p_email_delivered: sync.emailDelivered,
    p_odoo_lead_id: sync.odooLeadId,
    p_odoo_error: sync.odooError,
  });
}
