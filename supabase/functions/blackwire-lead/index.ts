/**
 * Edge Function blackwire-lead (projet Supabase « Apps »).
 * Reçoit un lead du site blackwire.ma (radar ou contact) et :
 *   1) l'enregistre dans blackwire.leads (registre de référence) ;
 *   2) en parallèle, l'envoie par e-mail (SMTP Hostinger) et crée la piste Odoo ;
 *   3) note le résultat des envois sur le lead.
 * Les secrets ne sont jamais dans le dépôt. Ils sont lus dans Supabase Vault (secrets nommés
 * blackwire_*, via public.blackwire_config) ou, à défaut, dans les secrets Edge Functions
 * (mêmes noms en majuscules) :
 *   blackwire_smtp_pass (mot de passe de support@blackwire.ma),
 *   blackwire_odoo_login et blackwire_odoo_api_key (utilisateur Odoo et sa clé).
 * Réglages facultatifs, avec leur valeur par défaut : blackwire_smtp_host (smtp.hostinger.com),
 *   blackwire_smtp_port (465), blackwire_smtp_user (support@blackwire.ma),
 *   blackwire_receiver_email (team@blackwire.ma), blackwire_odoo_url (https://erp.blackwire.ma),
 *   blackwire_odoo_db (base unique du serveur), blackwire_ntfy_url (https://ntfy.sh, serveur des push).
 * Alertes : à chaque lead, selon les réglages de l'admin (table blackwire.notification_settings),
 *   un push ntfy sur le téléphone et/ou un e-mail d'alerte court. Une alerte qui échoue n'a aucun effet
 *   sur l'enregistrement du lead. POST {action:"test_alert", token} envoie une alerte de test (admin connecté).
 * GET ?diag=1 : vérifie SMTP et Odoo sans rien envoyer ni créer.
 */
import nodemailer from "npm:nodemailer@6.9.16";
import { createOdooLead, createOdooLeadMcp, odooCheck, odooMcpCheck } from "./odoo.ts";
import {
  mimeHeader,
  parseNotificationSettings,
  parsePayload,
  renderAlert,
  renderAlertEmail,
  renderEmail,
  toLeadRow,
  toOdooLead,
  type LeadAlert,
  type NotificationSettings,
} from "./render.ts";

const env = (k: string) => Deno.env.get(k) ?? "";

// Configuration secrète : Vault d'abord (mise en cache pour l'instance), puis variables d'environnement.
let vault: Record<string, string> | null = null;
async function cfg(name: string): Promise<string> {
  if (vault === null) {
    try {
      vault = (await rpc<Record<string, string>>("blackwire_config", {})) ?? {};
    } catch (e) {
      console.error("[blackwire-lead] Vault :", errorText(e));
      vault = {};
    }
  }
  return vault[name] || env(name.toUpperCase());
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${fn} : HTTP ${res.status} ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}

async function smtp() {
  const user = (await cfg("blackwire_smtp_user")) || "support@blackwire.ma";
  const pass = await cfg("blackwire_smtp_pass");
  if (!pass) throw new Error("SMTP non configuré");
  const port = Number((await cfg("blackwire_smtp_port")) || 465);
  const transporter = nodemailer.createTransport({
    host: (await cfg("blackwire_smtp_host")) || "smtp.hostinger.com",
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10000,
  });
  return { transporter, user };
}

async function sendEmail(mail: { fromName: string; subject: string; html: string }, replyTo: string) {
  const { transporter, user } = await smtp();
  await transporter.sendMail({
    from: `"${mail.fromName}" <${user}>`,
    replyTo,
    to: (await cfg("blackwire_receiver_email")) || "team@blackwire.ma",
    subject: mail.subject,
    html: mail.html,
  });
}

/**
 * Odoo : voie JSON-RPC si une base est renseignée (blackwire_odoo_db), sinon point d'accès MCP
 * (blackwire_odoo_mcp_key, ou à défaut blackwire_odoo_api_key).
 */
async function odooConfig() {
  const url = (await cfg("blackwire_odoo_url")) || "https://erp.blackwire.ma";
  const db = await cfg("blackwire_odoo_db");
  const login = await cfg("blackwire_odoo_login");
  const apiKey = await cfg("blackwire_odoo_api_key");
  if (db && login && apiKey) return { kind: "jsonrpc" as const, cfg: { url, db, login, apiKey } };
  const key = (await cfg("blackwire_odoo_mcp_key")) || apiKey;
  return key ? { kind: "mcp" as const, cfg: { url, key } } : null;
}

async function createLeadInOdoo(input: Parameters<typeof createOdooLead>[1]): Promise<number> {
  const o = await odooConfig();
  if (!o) throw new Error("Odoo non configuré");
  return o.kind === "jsonrpc" ? createOdooLead(o.cfg, input) : createOdooLeadMcp(o.cfg, input);
}

const SITE_ADMIN_URL = "https://blackwire.ma/admin#leads";

async function sendAlertEmail(alert: LeadAlert, to: string) {
  const { transporter, user } = await smtp();
  const mail = renderAlertEmail(alert, SITE_ADMIN_URL);
  await transporter.sendMail({ from: `"Alertes Blackwire" <${user}>`, to, subject: mail.subject, html: mail.html });
}

/** Push ntfy : la rubrique (secrète) identifie le téléphone abonné. */
async function sendPush(alert: LeadAlert, topic: string) {
  const base = ((await cfg("blackwire_ntfy_url")) || "https://ntfy.sh").replace(/\/+$/, "");
  const res = await fetch(`${base}/${encodeURIComponent(topic)}`, {
    method: "POST",
    headers: {
      Title: mimeHeader(alert.title),
      Priority: "high",
      Tags: "bell",
      Click: SITE_ADMIN_URL,
      "Content-Type": "text/plain; charset=utf-8",
    },
    body: alert.body,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`ntfy : HTTP ${res.status}`);
}

/** Envoie l'alerte sur les canaux activés ; renvoie un résultat par canal (jamais d'exception). */
async function sendAlerts(alert: LeadAlert, s: NotificationSettings) {
  const jobs: { channel: "push" | "email"; run: Promise<void> }[] = [];
  if (s.push_enabled) jobs.push({ channel: "push", run: sendPush(alert, s.push_topic) });
  if (s.email_enabled) jobs.push({ channel: "email", run: sendAlertEmail(alert, s.email_to) });
  const results = await Promise.allSettled(jobs.map((j) => j.run));
  const out: Record<string, string> = {};
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`[blackwire-lead] Alerte ${jobs[i].channel} :`, errorText(r.reason));
    out[jobs[i].channel] = r.status === "fulfilled" ? "ok" : errorText(r.reason);
  });
  return out;
}

async function loadAlertSettings(): Promise<NotificationSettings> {
  try {
    return parseNotificationSettings(await rpc("blackwire_notification_settings", {}));
  } catch (e) {
    console.error("[blackwire-lead] Réglages d'alerte :", errorText(e));
    return parseNotificationSettings(null);
  }
}

/** Diagnostic sans effet : connexion SMTP, joignabilité et authentification Odoo. */
async function diagnose() {
  const out: Record<string, unknown> = {};
  try {
    const { transporter } = await smtp();
    await transporter.verify();
    out.smtp = "ok";
  } catch (e) {
    out.smtp = errorText(e);
  }
  for (const base of ["https://erp.blackwire.ma", "http://erp.blackwire.ma"]) {
    try {
      const r = await fetch(`${base}/web/webclient/version_info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "call", params: {} }),
        signal: AbortSignal.timeout(8000),
        redirect: "manual",
      });
      out[base] = `HTTP ${r.status} ${(await r.text()).slice(0, 120)}`;
    } catch (e) {
      out[base] = errorText(e);
    }
  }
  const odoo = await odooConfig();
  if (odoo) {
    out.odoo_mode = odoo.kind;
    try {
      out.odoo_auth = odoo.kind === "jsonrpc" ? await odooCheck(odoo.cfg) : await odooMcpCheck(odoo.cfg);
    } catch (e) {
      out.odoo_auth = errorText(e);
    }
  } else out.odoo_auth = "non configuré";
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "GET" && new URL(req.url).searchParams.get("diag") === "1") return json(await diagnose());
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Requête invalide." }, 400);
  }
  // Alerte de test depuis l'admin : le jeton de session est vérifié par la base.
  if (typeof body === "object" && body !== null && (body as Record<string, unknown>).action === "test_alert") {
    try {
      const token = String((body as Record<string, unknown>).token ?? "");
      const saved = parseNotificationSettings(await rpc("blackwire_admin_notifications", { p_token: token }));
      if (!saved.push_enabled && !saved.email_enabled) return json({ error: "no_channel" }, 400);
      const result = await sendAlerts({ title: "Alerte de test Blackwire", body: "Les alertes de nouveaux leads fonctionnent sur cet appareil." }, saved);
      const failed = Object.values(result).some((v) => v !== "ok");
      return json({ ok: !failed, result }, failed ? 502 : 200);
    } catch {
      return json({ error: "unauthorized" }, 401);
    }
  }

  const payload = parsePayload(body);
  if (!payload) return json({ error: "Données invalides." }, 400);

  let leadId: string | null = null;
  try {
    leadId = await rpc<string>("blackwire_record_lead", { p: toLeadRow(payload) });
  } catch (e) {
    const msg = errorText(e);
    console.error("[blackwire-lead] Enregistrement :", msg);
    // Limite anti-abus atteinte : on n'envoie rien d'autre.
    if (msg.includes("rate_limited")) return json({ stored: false, delivered: false, crm: false, received: false, error: "rate_limited" }, 429);
  }

  const mail = renderEmail(payload);
  const [mailResult, crmResult] = await Promise.allSettled([
    sendEmail(mail, payload.email),
    createLeadInOdoo(toOdooLead(payload, mail.html)),
    // Alertes réglées dans l'admin ; elles n'influent pas sur le résultat du lead.
    loadAlertSettings().then((s) => sendAlerts(renderAlert(payload), s)),
  ]);
  if (mailResult.status === "rejected") console.error("[blackwire-lead] E-mail :", errorText(mailResult.reason));
  if (crmResult.status === "rejected") console.error("[blackwire-lead] Odoo :", errorText(crmResult.reason));

  const delivered = mailResult.status === "fulfilled";
  const odooLeadId = crmResult.status === "fulfilled" ? crmResult.value : null;

  if (leadId) {
    try {
      await rpc("blackwire_update_lead_sync", {
        p_id: leadId,
        p_email_delivered: delivered,
        p_odoo_lead_id: odooLeadId,
        p_odoo_error: crmResult.status === "rejected" ? errorText(crmResult.reason) : null,
      });
    } catch (e) {
      console.error("[blackwire-lead] Suivi :", errorText(e));
    }
  }

  const stored = leadId !== null;
  const crm = odooLeadId !== null;
  return json({ stored, delivered, crm, received: stored || delivered || crm });
});
