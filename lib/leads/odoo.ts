/**
 * Création des pistes dans le CRM Odoo de Blackwire (Odoo 18, API JSON-RPC externe).
 * Authentification par clé API d'un utilisateur Odoo (Préférences > Sécurité du compte).
 * À n'importer que depuis les routes API.
 */

const TIMEOUT_MS = 8000;

function config() {
  const url = process.env.ODOO_URL?.replace(/\/+$/, "");
  const db = process.env.ODOO_DB || null;
  const login = process.env.ODOO_LOGIN;
  const apiKey = process.env.ODOO_API_KEY;
  return url && login && apiKey ? { url, db, login, apiKey } : null;
}

export const odooConfigured = () => config() !== null;

let rpcId = 0;
async function jsonRpc<T>(url: string, service: string, method: string, args: unknown[]): Promise<T> {
  const res = await fetch(`${url}/jsonrpc`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", method: "call", id: ++rpcId, params: { service, method, args } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Odoo ${service}.${method} : HTTP ${res.status}`);
  const data = (await res.json()) as { result?: T; error?: { message?: string; data?: { message?: string } } };
  if (data.error) throw new Error(`Odoo ${service}.${method} : ${data.error.data?.message ?? data.error.message ?? "erreur"}`);
  return data.result as T;
}

// Mis en cache pour la durée de vie de l'instance serverless.
let cachedUid: number | null = null;
let cachedDb: string | null = null;
const idCache = new Map<string, number | null>();

/** Sans ODOO_DB, on utilise la base du serveur s'il n'en héberge qu'une. */
async function resolveDb(url: string, configured: string | null): Promise<string> {
  if (configured) return configured;
  if (cachedDb) return cachedDb;
  const dbs = await jsonRpc<string[]>(url, "db", "list", []).catch(() => []);
  if (dbs.length !== 1) throw new Error("Odoo : renseigner ODOO_DB (base introuvable ou serveur multi-bases).");
  cachedDb = dbs[0];
  return cachedDb;
}

async function session() {
  const cfg = config();
  if (!cfg) throw new Error("Odoo non configuré (ODOO_URL, ODOO_LOGIN, ODOO_API_KEY).");
  const db = await resolveDb(cfg.url, cfg.db);
  if (cachedUid === null) {
    const uid = await jsonRpc<number | false>(cfg.url, "common", "authenticate", [db, cfg.login, cfg.apiKey, {}]);
    if (!uid) throw new Error("Odoo : identifiants refusés (vérifier ODOO_DB, ODOO_LOGIN, ODOO_API_KEY).");
    cachedUid = uid;
  }
  const uid = cachedUid;
  return {
    call: <T>(model: string, method: string, args: unknown[], kwargs: Record<string, unknown> = {}) =>
      jsonRpc<T>(cfg.url, "object", "execute_kw", [db, uid, cfg.apiKey, model, method, args, kwargs]),
  };
}

type Session = Awaited<ReturnType<typeof session>>;

/** Identifiant d'un enregistrement par son nom exact ; null s'il n'existe pas (la piste est créée sans). */
async function idByName(s: Session, model: string, name: string): Promise<number | null> {
  const key = `${model}:${name}`;
  if (idCache.has(key)) return idCache.get(key)!;
  const ids = await s.call<number[]>(model, "search", [[["name", "=", name]]], { limit: 1 });
  const id = ids[0] ?? null;
  idCache.set(key, id);
  return id;
}

export interface OdooLeadInput {
  title: string;
  contactName: string;
  email: string;
  phone?: string;
  role?: string;
  /** HTML : récapitulatif affiché dans l'onglet « Notes internes » de la piste. */
  description: string;
  team: string;
  source: string;
  tags: string[];
  /** "0" à "3" étoiles. */
  priority?: "0" | "1" | "2" | "3";
}

/** Crée l'opportunité et renvoie son identifiant Odoo. */
export async function createOdooLead(input: OdooLeadInput): Promise<number> {
  const s = await session();
  const [teamId, sourceId, mediumId, ...tagIds] = await Promise.all([
    idByName(s, "crm.team", input.team),
    idByName(s, "utm.source", input.source),
    idByName(s, "utm.medium", "Website"),
    ...input.tags.map((t) => idByName(s, "crm.tag", t)),
  ]);

  const values: Record<string, unknown> = {
    name: input.title,
    type: "opportunity",
    contact_name: input.contactName,
    email_from: input.email,
    phone: input.phone || false,
    function: input.role || false,
    description: input.description,
    priority: input.priority ?? "1",
    tag_ids: [[6, 0, tagIds.filter((id): id is number => id !== null)]],
  };
  if (teamId) values.team_id = teamId;
  if (sourceId) values.source_id = sourceId;
  if (mediumId) values.medium_id = mediumId;

  return s.call<number>("crm.lead", "create", [values]);
}

/** Pour les tests. */
export function resetOdooCache() {
  cachedUid = null;
  cachedDb = null;
  idCache.clear();
}
