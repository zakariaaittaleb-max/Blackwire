/**
 * Tests du pipeline des leads contre de faux serveurs Supabase et Odoo.
 * Lancer : npm run test:radar
 */
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import { processLead } from "./index.ts";
import { resetOdooCache } from "./odoo.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- corps JSON arbitraire des faux serveurs
type Call = { path: string; headers: IncomingMessage["headers"]; body: any };
let calls: Call[] = [];
let odooFails = false;
let server: Server;

const NAMES: Record<string, number> = {
  "crm.team:Formation & Conseil": 1,
  "utm.source:Radar Digital Blackwire": 39,
  "utm.medium:Website": 1,
  "crm.tag:Source : Radar Digital": 26,
};

before(async () => {
  server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : null;
    calls.push({ path: req.url!, headers: req.headers, body });
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/rest/v1/rpc/blackwire_record_lead") return res.end(JSON.stringify("11111111-1111-1111-1111-111111111111"));
    if (req.url === "/rest/v1/rpc/blackwire_update_lead_sync") return res.end("");
    if (req.url === "/jsonrpc") {
      const { service, method, args } = body.params;
      if (service === "db" && method === "list") return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: ["blackwire_prod"] }));
      if (service === "common" && method === "authenticate") return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: 6 }));
      const [, , , model, m, a] = args;
      if (m === "search") {
        const name = a[0][0][2];
        const id = NAMES[`${model}:${name}`];
        return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: id ? [id] : [] }));
      }
      if (m === "create") {
        if (odooFails) return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, error: { message: "Odoo Server Error", data: { message: "Accès refusé" } } }));
        return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: 77 }));
      }
    }
    res.statusCode = 404;
    res.end("{}");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  Object.assign(process.env, {
    SUPABASE_URL: `http://127.0.0.1:${port}/`,
    SUPABASE_SECRET_KEY: "sb_secret_test",
    ODOO_URL: `http://127.0.0.1:${port}`,
    ODOO_DB: "blackwire",
    ODOO_LOGIN: "site@blackwire.ma",
    ODOO_API_KEY: "odoo-key",
  });
});

after(() => server.close());
beforeEach(() => {
  calls = [];
  odooFails = false;
  resetOdooCache();
});

const row = { source: "radar" as const, name: "Amina", email: "amina@example.ma", phone: "+212612345678", consent: true };
const mail = { fromName: "Test", replyTo: "amina@example.ma", subject: "s", html: "<p>x</p>" };
const crm = {
  title: "Radar Digital — Amina — 30/100",
  contactName: "Amina",
  email: "amina@example.ma",
  description: "<p>x</p>",
  team: "Formation & Conseil",
  source: "Radar Digital Blackwire",
  tags: ["Source : Radar Digital", "Étiquette inexistante"],
};

test("enregistre en base, crée la piste Odoo et note le suivi", async () => {
  const out = await processLead("test", row, mail, crm);
  assert.deepEqual(out, { stored: true, delivered: false, crm: true, received: true });

  const insert = calls.find((c) => c.path === "/rest/v1/rpc/blackwire_record_lead")!;
  assert.equal(insert.headers.apikey, "sb_secret_test");
  assert.equal(insert.headers.authorization, undefined, "une clé sb_secret ne va pas dans Authorization");
  assert.equal(insert.body.p.email, "amina@example.ma");

  const create = calls.find((c) => c.body?.params?.args?.[4] === "create")!;
  const values = create.body.params.args[5][0];
  assert.equal(values.type, "opportunity");
  assert.equal(values.team_id, 1);
  assert.equal(values.source_id, 39);
  assert.equal(values.medium_id, 1);
  assert.deepEqual(values.tag_ids, [[6, 0, [26]]], "une étiquette inconnue est ignorée");

  const sync = calls.find((c) => c.path === "/rest/v1/rpc/blackwire_update_lead_sync")!;
  assert.deepEqual(sync.body, { p_id: "11111111-1111-1111-1111-111111111111", p_email_delivered: false, p_odoo_lead_id: 77, p_odoo_error: null });
});

test("un échec Odoo n'empêche pas l'enregistrement et l'erreur est notée", async () => {
  odooFails = true;
  const out = await processLead("test", row, mail, crm);
  assert.deepEqual(out, { stored: true, delivered: false, crm: false, received: true });
  const sync = calls.find((c) => c.path === "/rest/v1/rpc/blackwire_update_lead_sync")!;
  assert.equal(sync.body.p_odoo_lead_id, null);
  assert.match(sync.body.p_odoo_error, /Accès refusé/);
});

test("aucun canal configuré : le lead n'est pas reçu", async () => {
  const saved = { ...process.env };
  delete process.env.SUPABASE_URL;
  delete process.env.ODOO_URL;
  try {
    const out = await processLead("test", row, mail, crm);
    assert.deepEqual(out, { stored: false, delivered: false, crm: false, received: false });
    assert.equal(calls.length, 0);
  } finally {
    Object.assign(process.env, saved);
  }
});

test("sans ODOO_DB, la base unique du serveur est utilisée", async () => {
  const saved = process.env.ODOO_DB;
  delete process.env.ODOO_DB;
  try {
    const out = await processLead("test", row, mail, crm);
    assert.equal(out.crm, true);
    const auth = calls.find((c) => c.body?.params?.method === "authenticate")!;
    assert.equal(auth.body.params.args[0], "blackwire_prod");
  } finally {
    process.env.ODOO_DB = saved;
  }
});
