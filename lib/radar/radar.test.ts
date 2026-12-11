/**
 * Tests du moteur du radar. Lancer avec : npm run test:radar
 * (Node ≥ 22.18 exécute directement le TypeScript.)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AXES, OFFERS, QUESTIONS, REFERENCES, SECTORS, type Level } from "./framework.ts";
import { computeRadar, levelToScore, missingAnswers, scoreToLevel, type Answers } from "./scoring.ts";
import { parseSubmission } from "./validation.ts";
import { computePositioning, parseSectorStats, priorGlobal, positioningSentence, verdictOf } from "./benchmark.ts";
import { BENCHMARK_MIN_PERCENTILE, BENCHMARK_PRIOR_WEIGHT } from "./framework.ts";

const all = (level: Level): Answers => Object.fromEntries(QUESTIONS.map((q) => [q.id, level]));

test("le référentiel est cohérent : 5 axes × 4 critères, 5 niveaux, identifiants uniques", () => {
  assert.equal(AXES.length, 5);
  assert.equal(QUESTIONS.length, 20);
  for (const axis of AXES) assert.equal(QUESTIONS.filter((q) => q.axis === axis.id).length, 4, axis.id);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 20);
  const refIds = new Set(REFERENCES.map((r) => r.id));
  for (const axis of AXES) for (const ref of axis.references) assert.ok(refIds.has(ref), `${axis.id} → ${ref}`);
  for (const q of QUESTIONS) assert.ok(q.action.offer in OFFERS, q.id);
  for (const q of QUESTIONS) {
    assert.equal(q.levels.length, 5, q.id);
    assert.ok(q.levels.every((l) => l.trim().length > 0), q.id);
  }
});

test("les poids de chaque secteur somment à 1", () => {
  for (const s of SECTORS) {
    const sum = Object.values(s.weights).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-9, `${s.id} : ${sum}`);
  }
});

test("conversion niveau ↔ score aux bornes", () => {
  assert.equal(levelToScore(1), 0);
  assert.equal(levelToScore(3), 50);
  assert.equal(levelToScore(5), 100);
  assert.equal(scoreToLevel(0), 1);
  assert.equal(scoreToLevel(19.9), 1);
  assert.equal(scoreToLevel(20), 2);
  assert.equal(scoreToLevel(59.9), 3);
  assert.equal(scoreToLevel(60), 4);
  assert.equal(scoreToLevel(100), 5);
});

test("tout au niveau 1 donne 0/100 Initial ; tout au niveau 5 donne 100/100 Optimisé, sans feuille de route", () => {
  for (const s of SECTORS) {
    const low = computeRadar(all(1), s.id);
    assert.equal(low.globalScore, 0);
    assert.equal(low.globalLevelName, "Initial");
    assert.equal(low.roadmap.length, 5);

    const high = computeRadar(all(5), s.id);
    assert.equal(high.globalScore, 100);
    assert.equal(high.globalLevelName, "Optimisé");
    assert.equal(high.roadmap.length, 0);
  }
});

test("la pondération sectorielle change le score global, pas les scores par axe", () => {
  // Data fort (5), reste faible (1).
  const answers = all(1);
  for (const q of QUESTIONS.filter((q) => q.axis === "data")) answers[q.id] = 5;
  const sante = computeRadar(answers, "sante");
  const autre = computeRadar(answers, "autre");
  assert.equal(sante.globalScore, 30); // poids data 0,30
  assert.equal(autre.globalScore, 20); // poids data 0,20
  assert.deepEqual(
    sante.axes.map((a) => a.score),
    autre.axes.map((a) => a.score),
  );
});

test("la feuille de route cible les critères faibles, au plus 2 par axe", () => {
  const answers = all(4);
  answers.IA1 = 1;
  answers.IA2 = 1;
  answers.IA3 = 1;
  answers.C3 = 2;
  const r = computeRadar(answers, "autre");
  assert.ok(r.roadmap.length <= 5);
  assert.equal(r.roadmap.filter((i) => i.axis === "ia").length, 2);
  assert.ok(r.roadmap.some((i) => i.questionId === "C3"));
  // Les deux premières actions viennent de l'axe IA, le plus faible.
  assert.deepEqual(r.roadmap.slice(0, 2).map((i) => i.axis), ["ia", "ia"]);
  assert.equal(r.offers[0].offer, "automatisation");
});

test("un axe infrastructure faible fait remonter l'offre Infrastructure & ERP", () => {
  const answers = all(4);
  for (const q of QUESTIONS.filter((q) => q.axis === "infrastructure")) answers[q.id] = 1;
  const r = computeRadar(answers, "industrie");
  assert.equal(r.offers[0].offer, "infrastructure");
  assert.equal(r.offers.length, Object.keys(OFFERS).length);
  assert.deepEqual(r.roadmap.slice(0, 2).map((i) => i.axis), ["infrastructure", "infrastructure"]);
  assert.equal(r.axes.find((a) => a.axis === "infrastructure")!.weight, 0.3);
});

test("un questionnaire incomplet est refusé", () => {
  const partial = all(3);
  delete partial.D1;
  assert.deepEqual(missingAnswers(partial), ["D1"]);
  assert.throws(() => computeRadar(partial, "autre"), /D1/);
});

test("la validation serveur rejette les valeurs hors échelle et les champs invalides", () => {
  const bad = parseSubmission({
    sectorId: "inconnu",
    sizeId: "10-49",
    answers: { ...all(3), D1: 7 },
    lead: { name: "A", email: "pas-un-email", phone: "12", role: "Pirate", rdvMode: "visio", consent: false },
  });
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    for (const k of ["sectorId", "answers", "name", "email", "phone", "role", "consent"]) assert.ok(k in bad.errors, k);
  }

  const good = parseSubmission({
    sectorId: "sante",
    sizeId: "1-9",
    answers: all(3),
    lead: { name: "Dr Amina", email: "Amina@Exemple.ma ", phone: "+212 6 12 34 56 78", role: "Associé / Praticien", rdvMode: "presentiel", consent: true },
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.value.lead.email, "amina@exemple.ma");
    assert.equal(good.value.lead.phone, "+212612345678");
  }
});

test("chaque secteur a un repère d'expert sur chaque axe, entre 0 et 100", () => {
  for (const s of SECTORS) {
    for (const a of AXES) {
      const v = s.reference[a.id];
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 100, `${s.id}.${a.id} : ${v}`);
    }
  }
});

test("positionnement sans données : le repère est l'estimation d'expert", () => {
  const r = computeRadar(all(3), "sante"); // 50 partout
  for (const stats of [null, { n: 0, mean: null, below: null }, { n: 3, mean: null, below: null }]) {
    const p = computePositioning(r, stats);
    assert.equal(p.basis, "estimation");
    assert.equal(p.dataShare, 0);
    assert.equal(p.global.reference, priorGlobal("sante"));
    const ia = p.axes.find((x) => x.key === "ia")!;
    assert.equal(ia.reference, SECTORS.find((s) => s.id === "sante")!.reference.ia);
    assert.equal(ia.verdict, "au-dessus");
    assert.equal(p.global.percentile, null);
  }
});

test("positionnement avec données : moyenne pondérée entre estimation et mesure, rang seulement au-delà du seuil", () => {
  const r = computeRadar(all(3), "industrie");
  const K = BENCHMARK_PRIOR_WEIGHT;
  const prior = priorGlobal("industrie");
  const mean = { global: 70, digitalisation: 70, infrastructure: 70, data: 70, ia: 70, competences: 70 };
  const below = { global: 30, digitalisation: 30, infrastructure: 30, data: 30, ia: 30, competences: 30 };

  const few = computePositioning(r, { n: 10, mean, below });
  assert.equal(few.basis, "mixte");
  assert.equal(few.global.reference, Math.round(((K * prior + 10 * 70) / (K + 10)) * 10) / 10);
  assert.equal(few.global.percentile, null, "pas de rang sous le seuil");

  const many = computePositioning(r, { n: BENCHMARK_MIN_PERCENTILE * 10, mean, below });
  assert.ok(Math.abs(many.global.reference - 70) < Math.abs(few.global.reference - 70), "plus de données → plus proche de la mesure");
  assert.equal(many.global.percentile, 30);
  assert.equal(many.global.verdict, "en dessous");
  assert.match(positioningSentence(many), /mieux que 30 %/);
});

test("verdict : tolérance de 5 points autour du repère", () => {
  assert.equal(verdictOf(5), "dans la moyenne");
  assert.equal(verdictOf(-5), "dans la moyenne");
  assert.equal(verdictOf(5.1), "au-dessus");
  assert.equal(verdictOf(-5.1), "en dessous");
});

test("lecture des statistiques Supabase : forme attendue ou null", () => {
  assert.equal(parseSectorStats(null), null);
  assert.equal(parseSectorStats({ n: "x" }), null);
  assert.deepEqual(parseSectorStats({ n: 2, mean: null, below: null }), { n: 2, mean: null, below: null });
  const s = parseSectorStats({ n: 6, mean: { global: 35, ia: 17.5, inconnu: 3 }, below: { global: 50 } })!;
  assert.deepEqual(s.mean, { global: 35, ia: 17.5 });
  assert.deepEqual(s.below, { global: 50 });
});
