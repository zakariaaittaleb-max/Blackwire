/**
 * Tests du pipeline des leads : logique de l'Edge Function (validation, rendu, routage),
 * client Odoo MCP contre un faux serveur, et appel de la fonction par le site.
 * Lancer : npm test
 */
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import { createOdooLeadMcp, resetOdooCache } from "../../supabase/functions/blackwire-lead/odoo.ts";
import { parsePayload, renderEmail, toLeadRow, toOdooLead } from "../../supabase/functions/blackwire-lead/render.ts";
import { processLead } from "./index.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- corps JSON arbitraire du faux serveur
type Call = { path: string; headers: IncomingMessage["headers"]; body: any };
let calls: Call[] = [];
let server: Server;
let base = "";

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
    if (req.url === "/functions/v1/blackwire-lead") {
      return res.end(JSON.stringify({ stored: true, delivered: true, crm: false, received: true }));
    }
    if (req.url === "/mcp") {
      if (body.method === "initialize") {
        res.setHeader("Mcp-Session-Id", "sess-1");
        return res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { protocolVersion: "2025-03-26" } }));
      }
      if (body.method === "notifications/initialized") return res.end("");
      const { name, arguments: args } = body.params;
      const reply = (obj: unknown) =>
        // Réponse au format SSE, comme certains serveurs MCP.
        res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { content: [{ type: "text", text: JSON.stringify(obj) }] } })}\n\n`);
      if (name === "search_records") {
        const id = NAMES[`${args.model}:${args.domain[0][2]}`];
        return reply({ records: id ? [{ id }] : [] });
      }
      if (name === "create_record") return reply({ success: true, id: 77 });
    }
    res.statusCode = 404;
    res.end("{}");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});

after(() => server.close());
beforeEach(() => {
  calls = [];
  resetOdooCache();
});

const radarPayload = {
  source: "radar",
  name: "Amina <b>Test</b>",
  email: "AMINA@example.ma",
  phone: "06 12 34 56 78",
  role: "Dirigeant / Gérant",
  rdvMode: "visio",
  consent: true,
  radar: {
    sectorId: "sante",
    sizeId: "10-49",
    sectorLabel: "Santé",
    sizeLabel: "10 à 49 personnes",
    frameworkVersion: "1.0",
    globalScore: 31.25,
    globalLevel: 2,
    globalLevelName: "Géré",
    axes: [{ id: "data", name: "Data", score: 25, levelName: "Géré" }],
    roadmap: [{ questionId: "DT1", title: "Cartographier <script>", horizon: "0-3 mois", offerName: "Audit digital" }],
    answers: [{ id: "DT1", criterion: "Données", level: 2 }],
    topOffer: "automatisation",
    topOfferName: "Automatisation & intégration IA",
    weightsText: "Data 35 %",
  },
};

test("les informations particulières arrivent dans l'e-mail, échappées", () => {
  const p = parsePayload({ ...radarPayload, message: "Deux sites <i>Tanger</i> & Rabat" })!;
  assert.equal(p.message, "Deux sites <i>Tanger</i> & Rabat");
  const { html } = renderEmail(p);
  assert.ok(html.includes("Informations particulières"));
  assert.ok(html.includes("Deux sites &lt;i&gt;Tanger&lt;/i&gt; &amp; Rabat"));
  assert.ok(!html.includes("<i>Tanger</i>"));
  assert.ok(!renderEmail(parsePayload(radarPayload)!).html.includes("Informations particulières"), "sans texte, pas de ligne");
});

test("la validation nettoie la charge utile et refuse l'inexploitable", () => {
  const p = parsePayload(radarPayload)!;
  assert.equal(p.email, "amina@example.ma");
  assert.equal(p.phone, "0612345678");
  assert.equal(parsePayload({ ...radarPayload, email: "pas-un-email" }), null);
  assert.equal(parsePayload({ ...radarPayload, radar: undefined }), null, "un radar sans résultats est refusé");
  assert.equal(parsePayload({ source: "contact", name: "Karim", email: "k@ex.ma" }), null, "un contact sans message est refusé");
  assert.equal(parsePayload({ ...radarPayload, radar: { ...radarPayload.radar, globalScore: 999 } })!.radar!.globalScore, 100);
});

test("l'e-mail échappe tout le texte reçu", () => {
  const { html, subject } = renderEmail(parsePayload(radarPayload)!);
  assert.ok(!html.includes("<script>") && html.includes("&lt;script&gt;"));
  assert.ok(html.includes("Amina &lt;b&gt;Test&lt;/b&gt;"));
  assert.match(subject, /31\/100/);
});

test("routage Odoo : radar et contact", () => {
  const radar = toOdooLead(parsePayload(radarPayload)!, "<p/>");
  assert.equal(radar.team, "Formation & Conseil");
  assert.deepEqual(radar.tags, ["Source : Radar Digital", "Métier : IA / automatisation", "Persona : DG"]);
  assert.equal(radar.priority, "2");
  const infra = toOdooLead(
    parsePayload({ ...radarPayload, role: "Autre", radar: { ...radarPayload.radar, topOffer: "infrastructure", answers: [{ id: "INF2", criterion: "Réseau & câblage", level: 1 }] } })!,
    "<p/>",
  );
  assert.equal(infra.team, "Intégration IT/OT");
  assert.deepEqual(infra.tags, ["Source : Radar Digital", "Métier : ERP", "Métier : Câblage / courants faibles"]);
  assert.equal(parsePayload({ ...radarPayload, radar: { ...radarPayload.radar, topOffer: "toString" } })!.radar!.topOffer, "audit");
  const contact = toOdooLead(parsePayload({ source: "contact", name: "Karim", email: "k@ex.ma", subject: "ERP, outils de gestion & infrastructure", message: "Bonjour" })!, "<p/>");
  assert.equal(contact.team, "Intégration IT/OT");
  assert.deepEqual(contact.tags, ["Source : Inbound", "Métier : ERP"]);
  const row = toLeadRow(parsePayload(radarPayload)!);
  assert.deepEqual(row.answers, { DT1: 2 });
  assert.equal(row.global_score, 31.3);
});

test("Odoo MCP : session, recherche des identifiants et création de la piste", async () => {
  const input = toOdooLead(parsePayload(radarPayload)!, "<p/>");
  const id = await createOdooLeadMcp({ url: base, key: "cle-mcp" }, { ...input, tags: [...input.tags, "Étiquette inexistante"] });
  assert.equal(id, 77);
  const mcp = calls.filter((c) => c.path === "/mcp");
  assert.equal(mcp[0].body.method, "initialize");
  assert.equal(mcp[0].headers.authorization, "Bearer cle-mcp");
  assert.equal(mcp.at(-1)!.headers["mcp-session-id"], "sess-1");
  const values = mcp.at(-1)!.body.params.arguments.values;
  assert.equal(values.type, "lead", "le site crée des pistes, pas des opportunités");
  assert.equal(values.team_id, 1);
  assert.equal(values.source_id, 39);
  assert.deepEqual(values.tag_ids, [[6, 0, [26]]], "seules les étiquettes existantes sont liées");
});

test("le site transmet le lead à l'Edge Function avec la clé publique", async () => {
  process.env.SUPABASE_URL = base;
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  try {
    const out = await processLead(parsePayload(radarPayload)!);
    assert.deepEqual(out, { stored: true, delivered: true, crm: false, received: true });
    const call = calls.find((c) => c.path === "/functions/v1/blackwire-lead")!;
    assert.equal(call.headers.apikey, "sb_publishable_test");
    assert.equal(call.body.radar.topOffer, "automatisation");
  } finally {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_PUBLISHABLE_KEY;
  }
});

test("fonction injoignable : le lead n'est pas reçu, sans planter", async () => {
  process.env.SUPABASE_URL = "http://127.0.0.1:1";
  try {
    const out = await processLead(parsePayload(radarPayload)!);
    assert.equal(out.received, false);
  } finally {
    delete process.env.SUPABASE_URL;
  }
});

test("la précision du secteur « Autre » est gardée et enregistrée", () => {
  const p = parsePayload({ ...radarPayload, radar: { ...radarPayload.radar, sectorId: "autre", sectorLabel: "Autre : Énergie", sectorOther: "Énergie" } })!;
  assert.equal(p.radar!.sectorOther, "Énergie");
  assert.equal(toLeadRow(p).sector_other, "Énergie");
  assert.ok(renderEmail(p).html.includes("Autre : Énergie"));
  assert.equal(toLeadRow(parsePayload(radarPayload)!).sector_other, null, "vide hors « Autre »");
});

/* ───────────────────────── Alertes de nouveau lead ───────────────────────── */

test("alertes : réglages inexploitables = canal éteint", async () => {
  const { parseNotificationSettings } = await import("../../supabase/functions/blackwire-lead/render.ts");
  assert.deepEqual(parseNotificationSettings(null), { push_enabled: false, push_topic: "", email_enabled: false, email_to: "" });
  // Activé mais sans destination valide : éteint.
  const bad = parseNotificationSettings({ push_enabled: true, push_topic: "a b", email_enabled: true, email_to: "pas-un-mail" });
  assert.equal(bad.push_enabled, false);
  assert.equal(bad.email_enabled, false);
  const ok = parseNotificationSettings({ push_enabled: true, push_topic: "blackwire-abc123xyz", email_enabled: true, email_to: " Moi@Example.com " });
  assert.deepEqual(ok, { push_enabled: true, push_topic: "blackwire-abc123xyz", email_enabled: true, email_to: "moi@example.com" });
});

test("alertes : le texte ne contient ni téléphone, ni e-mail, ni message du prospect", async () => {
  const { renderAlert, renderAlertEmail, mimeHeader } = await import("../../supabase/functions/blackwire-lead/render.ts");
  const contact = parsePayload({ source: "contact", name: "Sara Alami", email: "sara@exemple.ma", subject: "Audit ERP", message: "Mon secret <b>x</b>" })!;
  const a = renderAlert(contact);
  assert.equal(a.title, "Nouveau contact : Sara Alami");
  assert.equal(a.body, "Audit ERP");
  assert.ok(!JSON.stringify(a).includes("sara@exemple.ma") && !JSON.stringify(a).includes("secret"));

  // Le HTML de l'e-mail d'alerte échappe le contenu reçu.
  const evil = renderAlertEmail({ title: "<script>x</script>", body: "a & b" }, "https://blackwire.ma/admin");
  assert.ok(!evil.html.includes("<script>") && evil.html.includes("a &amp; b"));

  // Les en-têtes HTTP sont encodés pour supporter les accents.
  assert.equal(mimeHeader("Nouveau lead é"), "=?UTF-8?B?Tm91dmVhdSBsZWFkIMOp?=");
});
