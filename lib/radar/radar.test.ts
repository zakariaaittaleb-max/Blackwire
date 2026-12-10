/**
 * Tests du moteur du radar. Lancer avec : npm run test:radar
 * (Node ≥ 22.18 exécute directement le TypeScript.)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AXES, OFFERS, QUESTIONS, REFERENCES, SECTORS, type Level } from "./framework.ts";
import { computeRadar, levelToScore, missingAnswers, scoreToLevel, type Answers } from "./scoring.ts";
import { parseSubmission, sectorDisplayLabel, isValidPhone } from "./validation.ts";
import { adaptPrompt, adaptText, parseScope, scopeLabel } from "./scope.ts";
import { composePhone, COUNTRIES, countryByIso } from "./phone.ts";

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

test("le téléphone : indicatif choisi, préfixe 0 retiré, saisie en + prioritaire", () => {
  assert.equal(composePhone("212", "06 12 34 56 78"), "+212612345678");
  assert.equal(composePhone("33", "06 12 34 56 78"), "+33612345678");
  assert.equal(composePhone("212", "+33 6 12 34 56 78"), "+33612345678", "un numéro saisi en + garde son indicatif");
  assert.equal(composePhone("212", "0033 6 12 34 56 78"), "+33612345678", "format 00 accepté");
  assert.equal(composePhone("212", ""), "");
  assert.equal(composePhone("", "+44 20 7946 0958"), "+442079460958", "pays « Autre » : saisie avec +");
  assert.equal(countryByIso("MA").dial, "212");
  assert.equal(countryByIso("inconnu").iso, COUNTRIES[0].iso, "repli sur le premier pays");
  for (const c of COUNTRIES.filter((x) => x.dial)) assert.ok(isValidPhone(composePhone(c.dial, "612345678")), c.name);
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

test("repères : zone × périmètre, un score sur 100 par axe, axes sectoriels marqués estimés", async () => {
  const { ZONES, formatBenchmark, resolveBenchmark } = await import("./benchmarks.ts");
  assert.deepEqual(ZONES.map((z) => z.zone).sort(), ["maroc", "ue"]);
  for (const z of ZONES) {
    const sets = [z.all, ...Object.values(z.sectors)];
    for (const set of sets) {
      assert.ok(set!.sources.length > 0, z.zone);
      for (const v of [set!.global, ...AXES.map((a) => set!.axes[a.id])]) {
        assert.ok(v.low <= v.value && v.value <= v.high, `${z.zone} : ${v.low} ≤ ${v.value} ≤ ${v.high}`);
        assert.ok(v.low >= 0 && v.high <= 100, z.zone);
        if (v.status === "lu") assert.equal(v.low, v.high, `${z.zone} : une valeur lue n'a pas de fourchette`);
      }
    }
    for (const id of Object.keys(z.sectors)) assert.ok(SECTORS.some((s) => s.id === id), `${z.zone} : secteur inconnu ${id}`);
  }
  const ueGlobal = resolveBenchmark("ue", "global", "sante", "Santé");
  assert.equal(ueGlobal.label, "UE · tous secteurs");
  assert.equal(formatBenchmark(ueGlobal.set!.axes.ia), "19");
  assert.equal(formatBenchmark(resolveBenchmark("maroc", "global", "sante", "Santé").set!.global), "≈ 21 (16–27)");
  assert.deepEqual(AXES.map((a) => ueGlobal.set!.axes[a.id].value), [47, 34, 49, 19, 50]);
  assert.equal(formatBenchmark(resolveBenchmark("ue", "secteur", "industrie", "Industrie").set!.global), "43");
  for (const z of ZONES) {
    for (const sector of SECTORS) {
      const r = resolveBenchmark(z.zone, "secteur", sector.id, sector.label);
      assert.ok(r.set, `${z.zone} · ${sector.id} : repère sectoriel attendu`);
      // Aucune dimension n'est publiée par secteur : les axes sectoriels sont toujours des estimations.
      for (const a of AXES) assert.equal(r.set!.axes[a.id].status, "estimé", `${z.zone} · ${sector.id} · ${a.id}`);
      if (z.zone === "maroc") assert.equal(r.set!.global.status, "estimé", `maroc · ${sector.id}`);
    }
  }
  const marocSante = resolveBenchmark("maroc", "secteur", "sante", "Santé");
  assert.equal(marocSante.label, "Maroc · Santé");
  const inconnu = resolveBenchmark("maroc", "secteur", "inexistant", "Inexistant");
  assert.equal(inconnu.set, null);
  assert.ok(inconnu.pending.length > 0);
});

test("la migration Supabase des repères correspond à lib/radar/benchmarks.ts", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const { benchmarksSql } = await import("./benchmarks-sql.ts");
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  // La dernière migration qui écrit les repères fait foi.
  const file = readdirSync(dir).filter((f) => /_blackwire_benchmarks.*\.sql$/.test(f)).sort().at(-1);
  assert.ok(file, "migration des repères absente");
  const sql = readFileSync(new URL(file!, dir), "utf8");
  const insert = sql.slice(sql.indexOf("insert into blackwire.benchmarks")).trim();
  assert.equal(insert, benchmarksSql().trim(), "relancer npm run benchmarks:sql et mettre à jour la migration");
});

test("secteur « Autre » : précision obligatoire, nettoyée et bornée", () => {
  const base = {
    sectorId: "autre",
    sizeId: "1-9",
    answers: all(3),
    lead: { name: "Karim", email: "karim@exemple.ma", phone: "0612345678", role: "Dirigeant / Gérant", rdvMode: "visio", consent: true },
  };
  const missing = parseSubmission(base);
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.ok("sectorOther" in missing.errors);

  const ok = parseSubmission({ ...base, sectorOther: "  Énergie   solaire " });
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.value.sectorOther, "Énergie solaire");
  assert.equal(parseSubmission({ ...base, sectorOther: "x".repeat(61) }).ok, false, "trop long");

  const sante = parseSubmission({ ...base, sectorId: "sante", sectorOther: "ignoré" });
  assert.equal(sante.ok, true);
  if (sante.ok) assert.equal(sante.value.sectorOther, "", "ignorée hors « Autre »");
  assert.equal(sectorDisplayLabel("Autre secteur", "autre", "Énergie"), "Autre : Énergie");
  assert.equal(sectorDisplayLabel("Santé", "sante", ""), "Santé");
});
