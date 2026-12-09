/**
 * Tests du moteur du radar. Lancer avec : npm run test:radar
 * (Node ≥ 22.18 exécute directement le TypeScript.)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AXES, OFFERS, QUESTIONS, REFERENCES, SECTORS, type Level } from "./framework.ts";
import { computeRadar, levelToScore, missingAnswers, scoreToLevel, type Answers } from "./scoring.ts";
import { parseSubmission } from "./validation.ts";
import { adaptPrompt, adaptText, parseScope, scopeLabel } from "./scope.ts";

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

test("les informations particulières sont facultatives, nettoyées et bornées", () => {
  const base = {
    sectorId: "sante",
    sizeId: "1-9",
    answers: all(3),
    lead: { name: "Dr Amina", email: "amina@exemple.ma", phone: "0612345678", role: "Associé / Praticien", rdvMode: "visio", consent: true },
  };
  const without = parseSubmission(base);
  assert.equal(without.ok, true);
  if (without.ok) assert.equal(without.value.lead.notes, "");

  const withNotes = parseSubmission({ ...base, lead: { ...base.lead, notes: "  Deux sites à Casablanca  " } });
  assert.equal(withNotes.ok, true);
  if (withNotes.ok) assert.equal(withNotes.value.lead.notes, "Deux sites à Casablanca");

  const tooLong = parseSubmission({ ...base, lead: { ...base.lead, notes: "x".repeat(1001) } });
  assert.equal(tooLong.ok, false);
  if (!tooLong.ok) assert.ok("notes" in tooLong.errors);
});

test("le périmètre : entreprise par défaut, département avec un nom valide", () => {
  assert.deepEqual(parseScope(undefined), { ok: true, value: { type: "entreprise", name: "" } });
  assert.deepEqual(parseScope({ type: "departement", name: "  Production  " }), { ok: true, value: { type: "departement", name: "Production" } });
  assert.equal(parseScope({ type: "departement", name: "A" }).ok, false, "nom trop court");
  assert.equal(parseScope({ type: "departement", name: "x".repeat(61) }).ok, false, "nom trop long");
  assert.equal(parseScope({ type: "pays" }).ok, false);
  assert.equal(scopeLabel({ type: "entreprise", name: "" }), "Toute l'entreprise");
});

test("les questions et réponses s'adaptent au département", () => {
  const dept = { type: "departement" as const, name: "Comptabilité" };
  const q = QUESTIONS.find((x) => x.id === "D1")!;
  assert.equal(adaptPrompt(q, dept), "Le département « Comptabilité » a-t-il une stratégie digitale ?");
  assert.equal(adaptPrompt(q, { type: "entreprise", name: "" }), q.prompt, "pas de changement pour l'entreprise");
  assert.equal(adaptText("Votre organisation pilote son digital.", dept), "Votre département « Comptabilité » pilote son digital.");
  assert.equal(adaptText("Pratiques définies dans l'organisation.", dept), "Pratiques définies dans le département « Comptabilité ».");
  const data = QUESTIONS.find((x) => x.axis === "data" && x.promptDepartement)!;
  assert.match(adaptPrompt(data, dept), /données du département « Comptabilité »/);
  for (const x of QUESTIONS) assert.ok(!adaptPrompt(x, dept).includes("{departement}"), x.id);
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
