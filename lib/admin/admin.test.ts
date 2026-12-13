/**
 * Tests de l'espace admin (calculs de synthèse). Lancer avec : npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { countSince, roadmapTitles, sectorSyntheses, type Lead, type SectorReference } from "./data.ts";
import { applyFilters, compareSector, includedDiagnostics, referenceGlobal, weeklyCounts, EMPTY_FILTERS } from "./stats.ts";
import { COLUMN_BY_ID, compareValues, matchesFilter } from "./columns.ts";

const lead = (over: Partial<Lead>): Lead => ({
  id: Math.random().toString(36).slice(2),
  created_at: "2026-12-10T10:00:00Z",
  last_contact_at: null,
  source: "radar",
  name: "Test",
  email: "t@test.invalid",
  phone: null,
  role: null,
  rdv_mode: null,
  sector_id: "sante",
  size_id: "1-9",
  subject: null,
  message: null,
  answers: null,
  global_score: 50,
  global_level: 3,
  axis_scores: { digitalisation: 50, infrastructure: 50, data: 50, ia: 50, competences: 50 },
  roadmap: null,
  framework_version: "2.0",
  consent: true,
  email_delivered: true,
  odoo_lead_id: null,
  odoo_error: null,
  status: "nouveau",
  ...over,
});

test("synthèse : moyenne, médiane et répartition par secteur ; les contacts sont exclus", () => {
  const leads = [
    lead({ sector_id: "sante", global_score: 20, global_level: 2, axis_scores: { ia: 10 } }),
    lead({ sector_id: "sante", global_score: 40, global_level: 3, axis_scores: { ia: 30 } }),
    lead({ sector_id: "sante", global_score: 90, global_level: 5, axis_scores: {} }),
    lead({ sector_id: "industrie", global_score: 60, global_level: 4 }),
    lead({ source: "contact", sector_id: null, global_score: null, global_level: null, axis_scores: null }),
  ];
  const { all, sectors } = sectorSyntheses(leads);
  assert.equal(all.n, 4);
  assert.deepEqual(sectors.map((s) => s.id), ["sante", "industrie"], "les secteurs vides sont omis");
  const sante = sectors[0];
  assert.equal(sante.n, 3);
  assert.equal(sante.globalMean, 50);
  assert.equal(sante.globalMedian, 40);
  assert.equal(sante.globalMin, 20);
  assert.equal(sante.globalMax, 90);
  assert.deepEqual(sante.levels, [0, 1, 1, 0, 1]);
  assert.equal(sante.axes.find((a) => a.id === "ia")!.mean, 20, "moyenne sur les seuls diagnostics qui ont l'axe");
  assert.equal(sante.axes.find((a) => a.id === "data")!.mean, null);
});

test("synthèse : un secteur inconnu est regroupé à part", () => {
  const { sectors } = sectorSyntheses([lead({ sector_id: "ancien-secteur" })]);
  assert.equal(sectors.length, 1);
  assert.equal(sectors[0].id, "inconnu");
});

test("feuille de route : titres et horizons, formes inattendues ignorées", () => {
  assert.deepEqual(roadmapTitles(null), []);
  assert.deepEqual(roadmapTitles([{ title: "A", horizon: "0-3 mois" }, { title: "B" }, 3, { x: 1 }]), ["A (0-3 mois)", "B"]);
});

test("leads des 30 derniers jours", () => {
  const now = Date.parse("2026-12-11T00:00:00Z");
  const leads = [lead({ created_at: "2026-12-01T00:00:00Z" }), lead({ created_at: "2026-10-01T00:00:00Z" })];
  assert.equal(countSince(leads, 30, now), 1);
});

/* ───────────── Tableau de bord : exclusions, repères, filtres ───────────── */

const ref = (sector_id: string, v: number): SectorReference => ({
  sector_id,
  digitalisation: v,
  infrastructure: v,
  data: v,
  ia: v,
  competences: v,
  source: "test",
  updated_at: "2026-12-11T00:00:00Z",
  updated_by: "test",
});

test("les leads exclus et les contacts ne comptent pas dans les statistiques", () => {
  const a = lead({ id: "a", global_score: 50 });
  const b = lead({ id: "b", global_score: 70 });
  const c = lead({ id: "c", source: "contact", global_score: null });
  assert.deepEqual(includedDiagnostics([a, b, c], new Set(["b"])).map((l) => l.id), ["a"]);
});

test("repère global pondéré par les poids du secteur, écart = données - recherche", () => {
  assert.equal(referenceGlobal(ref("sante", 40)), 40);
  const r = { ...ref("sante", 0), data: 100 }; // poids data santé = 0,3
  assert.equal(referenceGlobal(r), 30);

  const diag = [
    lead({ sector_id: "sante", global_score: 50, axis_scores: { digitalisation: 60, infrastructure: 40, data: 50, ia: 20, competences: 30 } }),
    lead({ sector_id: "sante", global_score: 70, axis_scores: { digitalisation: 80, infrastructure: 60, data: 70, ia: 40, competences: 50 } }),
  ];
  const cmp = compareSector("sante", diag, [ref("sante", 40)]);
  assert.equal(cmp.n, 2);
  assert.equal(cmp.axes[0].research, 40);
  assert.equal(cmp.axes[0].data, 70);
  assert.equal(cmp.axes[0].gap, 30);
  assert.equal(cmp.globalResearch, 40);
  assert.equal(cmp.globalData, 60);
});

test("« tous secteurs » : repère pondéré par le nombre de diagnostics de chaque secteur", () => {
  const diag = [lead({ sector_id: "sante" }), lead({ sector_id: "sante" }), lead({ sector_id: "sante" }), lead({ sector_id: "industrie" })];
  const cmp = compareSector("tous", diag, [ref("sante", 40), ref("industrie", 80)]);
  assert.equal(cmp.axes[0].research, 50); // (3×40 + 1×80) / 4
  const empty = compareSector("tous", [], [ref("sante", 40), ref("industrie", 80)]);
  assert.equal(empty.axes[0].research, 60, "sans données : moyenne simple");
  assert.equal(empty.axes[0].data, null);
});

test("filtres communs : période incluse et dimensions", () => {
  const leads = [
    lead({ created_at: "2026-12-01T08:00:00Z", sector_id: "sante" }),
    lead({ created_at: "2026-12-05T23:00:00Z", sector_id: "retail" }),
    lead({ created_at: "2026-12-06T00:00:00Z", sector_id: "sante", source: "contact" }),
  ];
  assert.equal(applyFilters(leads, { ...EMPTY_FILTERS, from: "2026-12-01", to: "2026-12-05" }).length, 2);
  assert.equal(applyFilters(leads, { ...EMPTY_FILTERS, sectors: ["sante"], sources: ["radar"] }).length, 1);
});

test("leads par semaine : semaines vides comprises", () => {
  const weeks = weeklyCounts([lead({ created_at: "2026-11-30T10:00:00Z" }), lead({ created_at: "2026-12-16T10:00:00Z", source: "contact" })]);
  assert.equal(weeks.length, 3);
  assert.deepEqual(weeks.map((w) => w.radar + w.contact), [1, 0, 1]);
});

test("grille : filtres de colonne et tri (vides en fin de liste)", () => {
  const ctx = { excluded: new Set(["x"]) };
  const l = lead({ id: "x", global_score: 42, name: "Atlas Santé" });
  assert.equal(matchesFilter(COLUMN_BY_ID.get("global_score")!, l, { type: "number", min: "40", max: "50" }, ctx), true);
  assert.equal(matchesFilter(COLUMN_BY_ID.get("global_score")!, l, { type: "number", min: "43", max: "" }, ctx), false);
  assert.equal(matchesFilter(COLUMN_BY_ID.get("name")!, l, { type: "text", contains: "atlas" }, ctx), true);
  assert.equal(matchesFilter(COLUMN_BY_ID.get("included")!, l, { type: "enum", values: ["non"] }, ctx), true);
  assert.equal(COLUMN_BY_ID.get("included")!.value(lead({ source: "contact", global_score: null }), ctx), null, "un contact est hors radar");
  assert.deepEqual([null, "b", "", "A"].sort(compareValues), ["A", "b", null, ""]);
});
