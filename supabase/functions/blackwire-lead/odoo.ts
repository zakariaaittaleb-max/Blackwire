/**
 * Création des pistes dans le CRM Odoo de Blackwire (Odoo 18).
 * Deux voies : l'API JSON-RPC (clé API + nom de base) ou le point d'accès MCP d'Odoo
 * (clé MCP, base implicite). Sans dépendance : fonctionne sous Deno comme sous Node (tests).
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- réponses JSON libres du serveur MCP */
import type { OdooLeadInput } from "./render.ts";

export interface OdooConfig {
  url: string;
  /** Facultatif : sans valeur, la base unique du serveur est utilisée. */
  db?: string | null;
  login: string;
  apiKey: string;
}

const TIMEOUT_MS = 8000;

let rpcId = 0;
async function jsonRpc<T>(url: string, service: string, method: string, args: unknown[]): Promise<T> {
  const res = await fetch(`${url}/jsonrpc`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", method: "call", id: ++rpcId, params: { service, method, args } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Odoo ${service}.${method} : HTTP ${res.status}`);
  const data = (await res.json()) as { result?: T; error?: { message?: string; data?: { message?: string } } };
  if (data.error) throw new Error(`Odoo ${service}.${method} : ${data.error.data?.message ?? data.error.message ?? "erreur"}`);
  return data.result as T;
}

// Mis en cache pour la durée de vie de l'instance.
let cachedUid: number | null = null;
let cachedDb: string | null = null;
const idCache = new Map<string, number | null>();

async function resolveDb(cfg: OdooConfig): Promise<string> {
  if (cfg.db) return cfg.db;
  if (cachedDb) return cachedDb;
  const dbs = await jsonRpc<string[]>(cfg.url, "db", "list", []).catch(() => []);
  if (dbs.length !== 1) throw new Error("Odoo : préciser la base (introuvable ou serveur multi-bases).");
  cachedDb = dbs[0];
  return cachedDb;
}

async function session(cfg: OdooConfig) {
  const url = cfg.url.replace(/\/+$/, "");
  const db = await resolveDb({ ...cfg, url });
  if (cachedUid === null) {
    const uid = await jsonRpc<number | false>(url, "common", "authenticate", [db, cfg.login, cfg.apiKey, {}]);
    if (!uid) throw new Error("Odoo : identifiants refusés (base, identifiant ou clé API).");
    cachedUid = uid;
  }
  const uid = cachedUid;
  return {
    call: <T>(model: string, method: string, args: unknown[], kwargs: Record<string, unknown> = {}) =>
      jsonRpc<T>(url, "object", "execute_kw", [db, uid, cfg.apiKey, model, method, args, kwargs]),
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

/** Crée la piste (lead) et renvoie son identifiant Odoo. */
export async function createOdooLead(cfg: OdooConfig, input: OdooLeadInput): Promise<number> {
  const s = await session(cfg);
  const [teamId, sourceId, mediumId, ...tagIds] = await Promise.all([
    idByName(s, "crm.team", input.team),
    idByName(s, "utm.source", input.source),
    idByName(s, "utm.medium", "Website"),
    ...input.tags.map((t) => idByName(s, "crm.tag", t)),
  ]);

  const values: Record<string, unknown> = {
    name: input.title,
    type: "lead", // Première phase : une piste, qualifiée ensuite en opportunité dans Odoo.
    contact_name: input.contactName,
    email_from: input.email,
    phone: input.phone || false,
    function: input.role || false,
    description: input.description,
    priority: input.priority,
    tag_ids: [[6, 0, tagIds.filter((id): id is number => id !== null)]],
  };
  if (teamId) values.team_id = teamId;
  if (sourceId) values.source_id = sourceId;
  if (mediumId) values.medium_id = mediumId;

  return s.call<number>("crm.lead", "create", [values]);
}

/** Vérifie la connexion (base et authentification) ; renvoie un résumé lisible. */
export async function odooCheck(cfg: OdooConfig): Promise<string> {
  const s = await session(cfg);
  const n = await s.call<number>("crm.lead", "search_count", [[]]);
  return `ok (uid ${cachedUid}, ${n} pistes visibles)`;
}

// --- Point d'accès MCP d'Odoo (/mcp) -------------------------------------------
// La clé MCP ne sert qu'à ce point d'accès, qui connaît sa base : pas besoin de son nom.

export interface OdooMcpConfig {
  url: string;
  key: string;
}

let mcpSession: string | null = null;

async function mcpPost(cfg: OdooMcpConfig, body: unknown): Promise<{ res: Response; data: any }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${cfg.key}`,
  };
  if (mcpSession) headers["Mcp-Session-Id"] = mcpSession;
  const res = await fetch(`${cfg.url.replace(/\/+$/, "")}/mcp`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Odoo MCP : HTTP ${res.status} ${text.slice(0, 200)}`);
  // Réponse JSON directe ou flux SSE (lignes « data: »).
  const raw = text.trim().startsWith("{") ? text : text.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5)).pop() ?? "";
  return { res, data: raw ? JSON.parse(raw) : null };
}

async function mcpTool(cfg: OdooMcpConfig, name: string, args: Record<string, unknown>): Promise<any> {
  if (mcpSession === null) {
    const { res } = await mcpPost(cfg, {
      jsonrpc: "2.0",
      id: ++rpcId,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "blackwire-site", version: "1.0" } },
    });
    mcpSession = res.headers.get("Mcp-Session-Id") ?? "";
    await mcpPost(cfg, { jsonrpc: "2.0", method: "notifications/initialized" }).catch(() => undefined);
  }
  const { data } = await mcpPost(cfg, { jsonrpc: "2.0", id: ++rpcId, method: "tools/call", params: { name, arguments: args } });
  if (data?.error) throw new Error(`Odoo MCP ${name} : ${data.error.message ?? "erreur"}`);
  const result = data?.result;
  if (result?.isError) throw new Error(`Odoo MCP ${name} : ${result.content?.map((c: { text?: string }) => c.text).join(" ").slice(0, 300)}`);
  if (result?.structuredContent) return result.structuredContent;
  const texts: string[] = (result?.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text);
  for (const t of texts.reverse()) {
    try {
      return JSON.parse(t);
    } catch {
      /* texte non JSON : on essaie le suivant */
    }
  }
  return null;
}

async function mcpIdByName(cfg: OdooMcpConfig, model: string, name: string): Promise<number | null> {
  const key = `mcp:${model}:${name}`;
  if (idCache.has(key)) return idCache.get(key)!;
  const r = await mcpTool(cfg, "search_records", { model, domain: [["name", "=", name]], fields: ["id"], limit: 1 });
  const id = r?.records?.[0]?.id ?? null;
  idCache.set(key, id);
  return id;
}

/** Crée la piste (lead) via le point d'accès MCP et renvoie son identifiant Odoo. */
export async function createOdooLeadMcp(cfg: OdooMcpConfig, input: OdooLeadInput): Promise<number> {
  const [teamId, sourceId, mediumId, ...tagIds] = await Promise.all([
    mcpIdByName(cfg, "crm.team", input.team),
    mcpIdByName(cfg, "utm.source", input.source),
    mcpIdByName(cfg, "utm.medium", "Website"),
    ...input.tags.map((t) => mcpIdByName(cfg, "crm.tag", t)),
  ]);
  const values: Record<string, unknown> = {
    name: input.title,
    type: "lead", // Première phase : une piste, qualifiée ensuite en opportunité dans Odoo.
    contact_name: input.contactName,
    email_from: input.email,
    phone: input.phone || false,
    function: input.role || false,
    description: input.description,
    priority: input.priority,
    tag_ids: [[6, 0, tagIds.filter((id): id is number => id !== null)]],
  };
  if (teamId) values.team_id = teamId;
  if (sourceId) values.source_id = sourceId;
  if (mediumId) values.medium_id = mediumId;
  const r = await mcpTool(cfg, "create_record", { model: "crm.lead", values });
  if (!r?.id) throw new Error("Odoo MCP : création sans identifiant en retour.");
  return r.id as number;
}

/** Diagnostic du point d'accès MCP (lecture seule). */
export async function odooMcpCheck(cfg: OdooMcpConfig): Promise<string> {
  const who = await mcpTool(cfg, "who_am_i", {});
  return `ok (${who?.login ?? "?"} · ${who?.company ?? "?"})`;
}

/** Pour les tests. */
export function resetOdooCache() {
  cachedUid = null;
  cachedDb = null;
  mcpSession = null;
  idCache.clear();
}
