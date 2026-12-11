/**
 * Tests de l'espace admin (calculs de synthèse). Lancer avec : npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { countSince, roadmapTitles, sectorSyntheses, type Lead } from "./data.ts";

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
