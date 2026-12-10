"use client";

import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import RadarChart, { OVERLAY_DASH, overlayColor, type RadarOverlay } from "./RadarChart";
import { ZONES, formatBenchmark, resolveBenchmark, type BenchmarkScope, type BenchmarkZone, type ResolvedBenchmark } from "@/lib/radar/benchmarks";
import {
  AXES,
  COMPANY_SIZES,
  MATURITY_LEVELS,
  OFFERS,
  QUESTIONS,
  REFERENCES,
  ROLES,
  SECTORS,
  type Level,
  type OfferId,
} from "@/lib/radar/framework";
import { computeRadar, getSector, missingAnswers, type Answers, type RadarResult } from "@/lib/radar/scoring";
import { NOTES_MAX, SECTOR_OTHER_MAX, parseSectorOther, validateLead, type FieldErrors, type Lead, type RdvMode } from "@/lib/radar/validation";
import { DEFAULT_SCOPE, DEPARTEMENT_NAME_MAX, adaptPrompt, adaptText, parseScope, scopeLabel, type Scope, type ScopeType } from "@/lib/radar/scope";
import { COUNTRIES, DEFAULT_COUNTRY_ISO, composePhone, countryByIso } from "@/lib/radar/phone";
import { company, whatsappUrl } from "@/config/company";
import { track } from "@/lib/analytics";

/* ───────────────────────── État & persistance ───────────────────────── */

type Step = "intro" | "profile" | "questions" | "gate" | "results";

interface State {
  step: Step;
  sectorId: string;
  /** Précision du secteur « Autre ». */
  sectorOther: string;
  sizeId: string;
  scope: Scope;
  answers: Answers;
  qIndex: number;
  result: RadarResult | null;
  leadName: string;
  leadPhone: string;
}

const STORAGE_KEY = "bw-radar-v1";
const INITIAL: State = { step: "intro", sectorId: "", sectorOther: "", sizeId: "", scope: DEFAULT_SCOPE, answers: {}, qIndex: 0, result: null, leadName: "", leadPhone: "" };

const C = {
  ivory: "#F7F5F0",
  paper: "#FFFFFF",
  ink: "#16171A",
  muted: "#5B5E66",
  line: "#E4E0D6",
  gold: "#EFBF04",
  goldDeep: "#8A6D00",
  night: "#0B0C0E",
};

const ease = [0.16, 1, 0.3, 1] as const;

/* ───────────────────────── Composant principal ───────────────────────── */

export default function RadarExperience() {
  // Reprise de session : un visiteur qui recharge la page ne perd pas ses réponses.
  // Ce composant n'est rendu que côté client (voir RadarClient), on peut lire le stockage ici.
  const [state, setState] = useState<State>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) return { ...INITIAL, ...JSON.parse(saved) };
    } catch {
      /* stockage indisponible : on repart de zéro */
    }
    return INITIAL;
  });
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const go = useCallback((patch: Partial<State>) => {
    setState((s) => ({ ...s, ...patch }));
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  const restart = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    go({ ...INITIAL, step: "profile" });
  };

  // Entonnoir du Radar dans GA4 : une étape vue = un événement (aucune donnée personnelle).
  useEffect(() => {
    track("radar_step", { step: state.step });
  }, [state.step]);

  const dark = state.step === "intro" || state.step === "results";

  return (
    <div ref={topRef} className="min-h-screen flex flex-col" style={{ background: dark ? C.night : C.ivory, color: dark ? "#F5F3EE" : C.ink, transition: "background 400ms ease" }}>
      <TopBar step={state.step} dark={dark} answered={Object.keys(state.answers).length} />
      <main className="flex-1 flex flex-col">
        {state.step === "intro" ? (
          <Intro onStart={() => go({ step: state.sectorId && state.sizeId && parseScope(state.scope).ok && parseSectorOther(state.sectorId, state.sectorOther ?? "").ok ? "questions" : "profile" })} resume={Object.keys(state.answers).length > 0} />
        ) : state.step === "profile" ? (
          <Profile
            sectorId={state.sectorId}
            sectorOther={state.sectorOther ?? ""}
            sizeId={state.sizeId}
            scope={state.scope}
            onChange={(p) => setState((s) => ({ ...s, ...p }))}
            onBack={() => go({ step: "intro" })}
            onNext={() => go({ step: "questions" })}
          />
        ) : state.step === "questions" ? (
          <Questions
            qIndex={state.qIndex}
            answers={state.answers}
            scope={state.scope}
            onAnswer={(id, level) => {
              setState((s) => {
                const answers = { ...s.answers, [id]: level };
                const next = s.qIndex + 1;
                if (next >= QUESTIONS.length) {
                  const missing = missingAnswers(answers);
                  if (missing.length === 0) return { ...s, answers, step: "gate" };
                  // Une question a été sautée : on y renvoie le répondant.
                  return { ...s, answers, qIndex: QUESTIONS.findIndex((q) => q.id === missing[0]) };
                }
                return { ...s, answers, qIndex: next };
              });
            }}
            onBack={() => (state.qIndex === 0 ? go({ step: "profile" }) : setState((s) => ({ ...s, qIndex: s.qIndex - 1 })))}
            onJump={(i) => setState((s) => ({ ...s, qIndex: i }))}
          />
        ) : state.step === "gate" ? (
          <Gate
            sectorId={state.sectorId}
            sectorOther={state.sectorOther ?? ""}
            sizeId={state.sizeId}
            scope={state.scope}
            answers={state.answers}
            onBack={() => go({ step: "questions", qIndex: QUESTIONS.length - 1 })}
            onDone={(result, lead) => go({ step: "results", result, leadName: lead.name, leadPhone: lead.phone })}
          />
        ) : state.result ? (
          <Results result={state.result} scope={state.scope} name={state.leadName} phone={state.leadPhone} onRestart={restart} />
        ) : (
          <Intro onStart={() => go({ step: "profile" })} resume={false} />
        )}
      </main>
    </div>
  );
}

/* ───────────────────────── Barre supérieure ───────────────────────── */

function TopBar({ step, dark, answered }: { step: Step; dark: boolean; answered: number }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-md" style={{ background: dark ? "rgba(11,12,14,0.78)" : "rgba(247,245,240,0.85)", borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.06)" : C.line}` }}>
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" aria-label="Blackwire, retour à l'accueil" className="hover:opacity-80 transition-opacity">
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-3 text-[13px]" style={{ color: dark ? "rgba(245,243,238,0.65)" : C.muted }}>
          <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: C.gold }} />
          <span>Radar Digital</span>
          {step === "questions" && (
            <span className="tabular-nums hidden sm:inline">
              · {Math.min(answered, QUESTIONS.length)}/{QUESTIONS.length} réponses
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

/* ───────────────────────── Boutons ───────────────────────── */

function PrimaryButton({ children, onClick, disabled, type = "button" }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="group inline-flex items-center justify-center gap-2.5 font-semibold text-[15px] px-7 py-3.5 rounded-full transition-all duration-200 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:brightness-105 cursor-pointer"
      style={{ background: C.gold, color: "#000", boxShadow: "0 0 28px rgba(239,191,4,0.22)" }}
    >
      {children}
      <svg className="w-4 h-4 transition-transform group-enabled:group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}

function GhostButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-2 text-[14px] font-medium px-2 py-2 rounded-lg opacity-70 hover:opacity-100 transition-opacity cursor-pointer">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M11 18l-6-6 6-6" />
      </svg>
      {children}
    </button>
  );
}

/* ───────────────────────── 1. Introduction ───────────────────────── */

const SAMPLE = AXES.map((a, i) => ({ label: a.short, score: [62, 45, 38, 24, 51][i] }));

function Intro({ onStart, resume }: { onStart: () => void; resume: boolean }) {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(60% 60% at 75% 40%, rgba(239,191,4,0.10), transparent 70%)" }} />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
            <p className="text-[13px] uppercase tracking-[0.16em] font-semibold" style={{ color: C.gold }}>
              Radar Digital Blackwire
            </p>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-[-0.035em] leading-[1.05] text-balance">
              Où en est votre organisation face au digital et à l&apos;IA&nbsp;?
            </h1>
            <p className="mt-6 text-[17px] leading-relaxed max-w-xl" style={{ color: "rgba(245,243,238,0.72)" }}>
              {QUESTIONS.length} questions, environ 5 minutes. Vous obtenez votre radar de maturité sur {AXES.length} axes, un score sur 100, une feuille de route priorisée. Un consultant vous rappelle sous 48&nbsp;h pour en parler.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <PrimaryButton onClick={onStart}>{resume ? "Reprendre le diagnostic" : "Démarrer le diagnostic"}</PrimaryButton>
              <span className="text-[13px]" style={{ color: "rgba(245,243,238,0.5)" }}>
                Gratuit · confidentiel · sans engagement
              </span>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.2 }} className="relative max-w-[460px] w-full mx-auto">
            <RadarChart data={SAMPLE} tone="dark" title="Exemple de radar" />
            <p className="text-center text-[12px] mt-2" style={{ color: "rgba(245,243,238,0.4)" }}>
              Exemple de résultat
            </p>
          </motion.div>
        </div>
      </section>

      <section style={{ background: C.ivory, color: C.ink }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">Les {AXES.length} axes évalués</h2>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {AXES.map((a, i) => (
              <div key={a.id} className="rounded-2xl p-6" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                <span className="text-[13px] font-semibold tabular-nums" style={{ color: C.goldDeep }}>
                  0{i + 1}
                </span>
                <h3 className="mt-3 text-[17px] font-semibold tracking-[-0.02em] leading-snug">{a.name}</h3>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: C.muted }}>
                  {a.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-14 grid lg:grid-cols-[1fr_1.4fr] gap-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">Fondé sur des référentiels reconnus</h2>
              <p className="mt-4 text-[15px] leading-relaxed" style={{ color: C.muted }}>
                Chaque réponse correspond à un niveau de maturité décrit concrètement, sur l&apos;échelle à 5 niveaux du CMMI. Le score global est pondéré selon votre secteur, et la méthode vous est montrée avec vos résultats.
              </p>
            </div>
            <ul className="grid sm:grid-cols-2 gap-3">
              {REFERENCES.map((r) => (
                <li key={r.id} className="rounded-xl p-4" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                  <p className="font-semibold text-[14px]">{r.name}</p>
                  <p className="text-[12.5px] mt-1" style={{ color: C.muted }}>
                    {r.publisher}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-14 flex justify-center">
            <PrimaryButton onClick={onStart}>{resume ? "Reprendre le diagnostic" : "Démarrer le diagnostic"}</PrimaryButton>
          </div>
        </div>
      </section>
    </>
  );
}

/* ───────────────────────── 2. Profil ───────────────────────── */

function Profile({
  sectorId,
  sectorOther,
  sizeId,
  scope,
  onChange,
  onBack,
  onNext,
}: {
  sectorId: string;
  sectorOther: string;
  sizeId: string;
  scope: Scope;
  onChange: (p: Partial<State>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const scopeReady = parseScope(scope).ok;
  const sectorReady = !!sectorId && parseSectorOther(sectorId, sectorOther).ok;
  const scopeOptions: [ScopeType, string, string][] = [
    ["entreprise", "Toute l'entreprise", "Une vue d'ensemble de l'organisation."],
    ["departement", "Un département", "Un service ou une équipe en particulier."],
  ];
  return (
    <section className="max-w-3xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-16">
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.goldDeep }}>
        Avant de commencer
      </p>
      <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-[-0.03em]">Parlez-nous de votre organisation</h1>
      <p className="mt-3 text-[15px]" style={{ color: C.muted }}>
        Votre secteur détermine la pondération des {AXES.length} axes dans votre score global.
      </p>

      <fieldset className="mt-9">
        <legend className="text-[15px] font-semibold mb-3">Secteur d&apos;activité</legend>
        <div className="grid sm:grid-cols-2 gap-3">
          {SECTORS.map((s) => {
            const active = sectorId === s.id;
            return (
              <label
                key={s.id}
                className="relative rounded-xl p-4 cursor-pointer transition-all focus-within:ring-2"
                style={{ background: C.paper, border: `1.5px solid ${active ? C.ink : C.line}`, boxShadow: active ? "0 2px 0 rgba(22,23,26,0.9)" : "none" }}
              >
                <input type="radio" name="sector" value={s.id} checked={active} onChange={() => onChange({ sectorId: s.id })} className="sr-only" />
                <span className="font-semibold text-[15px]">{s.label}</span>
                {s.examples && (
                  <span className="block text-[13px] mt-1" style={{ color: C.muted }}>
                    {s.examples}
                  </span>
                )}
              </label>
            );
          })}
        </div>
        {sectorId === "autre" && (
          <div className="mt-4">
            <label htmlFor="sector-other" className="block text-[14px] font-semibold mb-1.5">
              Précisez votre secteur
            </label>
            <input
              id="sector-other"
              type="text"
              maxLength={SECTOR_OTHER_MAX}
              placeholder="Ex. Énergie, Éducation privée, Pêche"
              className="w-full rounded-xl px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-[#16171A]/80"
              style={{ background: C.paper, border: `1.5px solid ${C.line}`, color: C.ink }}
              value={sectorOther}
              onChange={(e) => onChange({ sectorOther: e.target.value })}
            />
          </div>
        )}
      </fieldset>

      <fieldset className="mt-8">
        <legend className="text-[15px] font-semibold mb-3">Taille de l&apos;organisation</legend>
        <div className="flex flex-wrap gap-2.5">
          {COMPANY_SIZES.map((s) => {
            const active = sizeId === s.id;
            return (
              <label
                key={s.id}
                className="rounded-full px-4 py-2.5 text-[14px] cursor-pointer transition-colors focus-within:ring-2"
                style={{ background: active ? C.ink : C.paper, color: active ? "#fff" : C.ink, border: `1.5px solid ${active ? C.ink : C.line}` }}
              >
                <input type="radio" name="size" value={s.id} checked={active} onChange={() => onChange({ sizeId: s.id })} className="sr-only" />
                {s.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-8">
        <legend className="text-[15px] font-semibold mb-3">Périmètre du diagnostic</legend>
        <div className="grid sm:grid-cols-2 gap-3">
          {scopeOptions.map(([type, label, hint]) => {
            const active = scope.type === type;
            return (
              <label
                key={type}
                className="rounded-xl p-4 cursor-pointer transition-all focus-within:ring-2"
                style={{ background: C.paper, border: `1.5px solid ${active ? C.ink : C.line}`, boxShadow: active ? "0 2px 0 rgba(22,23,26,0.9)" : "none" }}
              >
                <input type="radio" name="scope" value={type} checked={active} onChange={() => onChange({ scope: { type, name: type === "entreprise" ? "" : scope.name } })} className="sr-only" />
                <span className="font-semibold text-[15px]">{label}</span>
                <span className="block text-[13px] mt-1" style={{ color: C.muted }}>
                  {hint}
                </span>
              </label>
            );
          })}
        </div>
        {scope.type === "departement" && (
          <div className="mt-4">
            <label htmlFor="scope-name" className="block text-[14px] font-semibold mb-1.5">
              Nom du département
            </label>
            <input
              id="scope-name"
              type="text"
              maxLength={DEPARTEMENT_NAME_MAX}
              placeholder="Ex. Production, Comptabilité, Agence de Rabat"
              className="w-full rounded-xl px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-[#16171A]/80"
              style={{ background: C.paper, border: `1.5px solid ${C.line}`, color: C.ink }}
              value={scope.name}
              onChange={(e) => onChange({ scope: { type: "departement", name: e.target.value } })}
            />
            <p className="mt-2 text-[13px]" style={{ color: C.muted }}>
              Les questions et votre rapport porteront sur ce département.
            </p>
          </div>
        )}
      </fieldset>

      <div className="mt-10 flex items-center justify-between">
        <GhostButton onClick={onBack}>Retour</GhostButton>
        <PrimaryButton onClick={onNext} disabled={!sectorReady || !sizeId || !scopeReady}>
          Commencer les {QUESTIONS.length} questions
        </PrimaryButton>
      </div>
    </section>
  );
}

/* ───────────────────────── 3. Questions ───────────────────────── */

function Questions({
  qIndex,
  answers,
  scope,
  onAnswer,
  onBack,
  onJump,
}: {
  qIndex: number;
  answers: Answers;
  scope: Scope;
  onAnswer: (id: string, level: Level) => void;
  onBack: () => void;
  onJump: (i: number) => void;
}) {
  const reduce = useReducedMotion();
  const q = QUESTIONS[Math.min(qIndex, QUESTIONS.length - 1)];
  const axisIndex = AXES.findIndex((a) => a.id === q.axis);
  const axis = AXES[axisIndex];
  const selected = answers[q.id];
  const [pending, setPending] = useState<Level | null>(null);

  const choose = useCallback(
    (level: Level) => {
      if (pending) return;
      setPending(level);
      // Courte pause pour que le choix soit visible avant de passer à la suite.
      window.setTimeout(() => {
        onAnswer(q.id, level);
        setPending(null);
      }, reduce ? 0 : 260);
    },
    [onAnswer, pending, q.id, reduce],
  );

  // Raccourcis clavier : 1 à 5 pour répondre, flèche gauche pour revenir.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) choose(n as Level);
      if (e.key === "ArrowLeft") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, onBack]);

  const shown = pending ?? selected;

  return (
    <section className="max-w-3xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12">
      {/* Progression par axe */}
      <div className="grid grid-cols-5 gap-2" aria-label="Progression par axe">
        {AXES.map((a, i) => {
          const qs = QUESTIONS.filter((x) => x.axis === a.id);
          return (
            <div key={a.id}>
              <div className="flex gap-1">
                {qs.map((x) => {
                  const idx = QUESTIONS.indexOf(x);
                  const done = answers[x.id] !== undefined;
                  const current = idx === qIndex;
                  return (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => (done || current ? onJump(idx) : undefined)}
                      aria-label={`Question ${idx + 1}${done ? " (répondue)" : ""}`}
                      className="h-1.5 flex-1 rounded-full transition-colors"
                      style={{ background: current ? C.ink : done ? C.gold : C.line, cursor: done ? "pointer" : "default" }}
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-[11.5px] font-medium truncate" style={{ color: i === axisIndex ? C.ink : C.muted }}>
                {a.short}
              </p>
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={q.id}
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -24 }}
          transition={{ duration: 0.28, ease }}
          className="mt-10"
        >
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.goldDeep }}>
            Axe {axisIndex + 1} · {axis.name}
          </p>
          <h1 className="mt-3 text-2xl sm:text-[32px] font-bold tracking-[-0.03em] leading-tight text-balance">{adaptPrompt(q, scope)}</h1>
          <p className="mt-2 text-[14px] tabular-nums" style={{ color: C.muted }}>
            Question {qIndex + 1} sur {QUESTIONS.length} · choisissez la situation la plus proche de la vôtre
          </p>

          <div role="radiogroup" aria-label={adaptPrompt(q, scope)} className="mt-7 flex flex-col gap-2.5">
            {q.levels.map((text, i) => {
              const level = (i + 1) as Level;
              const active = shown === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => choose(level)}
                  className="group text-left flex items-start gap-4 rounded-xl px-4 sm:px-5 py-4 transition-all duration-150 cursor-pointer hover:-translate-y-[1px]"
                  style={{
                    background: active ? C.ink : C.paper,
                    color: active ? "#fff" : C.ink,
                    border: `1.5px solid ${active ? C.ink : C.line}`,
                    boxShadow: active ? "0 6px 20px rgba(22,23,26,0.18)" : "0 1px 0 rgba(22,23,26,0.03)",
                  }}
                >
                  <span
                    className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-bold tabular-nums"
                    style={{ background: active ? C.gold : C.ivory, color: active ? "#000" : C.muted }}
                  >
                    {level}
                  </span>
                  <span className="flex-1">
                    <span className="block text-[15.5px] leading-snug">{adaptText(text, scope)}</span>
                    <span className="block text-[12px] mt-1" style={{ color: active ? "rgba(255,255,255,0.6)" : "#8D9098" }}>
                      Niveau {level} · {MATURITY_LEVELS[i].name}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <GhostButton onClick={onBack}>Précédent</GhostButton>
            <p className="text-[12px] hidden sm:block" style={{ color: "#8D9098" }}>
              Astuce : touches 1 à 5 pour répondre
            </p>
          </div>
          <p className="mt-6 text-[12px]" style={{ color: "#8D9098" }}>
            Référentiel : {q.source}
          </p>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/* ───────────────────────── 4. Coordonnées (obligatoires) ───────────────────────── */

function Gate({
  sectorId,
  sectorOther,
  sizeId,
  scope,
  answers,
  onBack,
  onDone,
}: {
  sectorId: string;
  sectorOther: string;
  sizeId: string;
  scope: Scope;
  answers: Answers;
  onBack: () => void;
  onDone: (result: RadarResult, lead: Lead) => void;
}) {
  const preview = useMemo(() => computeRadar(answers, sectorId), [answers, sectorId]);
  const [lead, setLead] = useState<Lead>({ name: "", email: "", phone: "", role: "", rdvMode: "indifferent", notes: "", consent: false });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [website, setWebsite] = useState("");
  const [countryIso, setCountryIso] = useState(DEFAULT_COUNTRY_ISO);

  const set = <K extends keyof Lead>(k: K, v: Lead[K]) => {
    setLead((l) => ({ ...l, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Le numéro part au format international (+indicatif…), indicatif choisi ou saisi.
    const fullLead: Lead = { ...lead, phone: composePhone(countryByIso(countryIso).dial, lead.phone) };
    const errs = validateLead(fullLead);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`lead-${first}`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectorId, sectorOther, sizeId, scope, answers, lead: fullLead, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 400 && data.fields) {
        setErrors(data.fields);
        setStatus("idle");
        return;
      }
      if (!res.ok || !data.result) throw new Error(data.error || "Erreur serveur");
      track("generate_lead", { form: "radar", sector: sectorId, size: sizeId, rdv_mode: fullLead.rdvMode });
      onDone(data.result as RadarResult, fullLead);
    } catch {
      setStatus("error");
    }
  };

  const input = "w-full rounded-xl px-4 py-3 text-[15px] outline-none transition-shadow focus:ring-2 focus:ring-[#16171A]/80";
  const field = (k: keyof Lead) => ({ background: C.paper, border: `1.5px solid ${errors[k] ? "#B42318" : C.line}`, color: C.ink });

  return (
    <section className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-16 grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16 items-start">
      <div className="lg:sticky lg:top-28">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.goldDeep }}>
          Diagnostic terminé
        </p>
        <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-tight">Votre radar est prêt.</h1>
        <p className="mt-4 text-[15.5px] leading-relaxed" style={{ color: C.muted }}>
          Indiquez où vous envoyer vos résultats. Vous accéderez immédiatement à votre radar, votre score détaillé, votre feuille de route et au rapport PDF. Un consultant vous rappelle ensuite sous 48&nbsp;h.
        </p>
        <div className="mt-8 rounded-2xl p-6 relative overflow-hidden" style={{ background: C.night }} aria-hidden>
          <div style={{ filter: "blur(7px)", opacity: 0.85 }}>
            <RadarChart data={preview.axes.map((a) => ({ label: AXES.find((x) => x.id === a.axis)!.short, score: a.score }))} tone="dark" showValues={false} animate={false} />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="rounded-full px-4 py-2 text-[13px] font-semibold" style={{ background: "rgba(11,12,14,0.8)", color: C.gold, border: "1px solid rgba(239,191,4,0.4)" }}>
              Résultats verrouillés
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="rounded-2xl p-6 sm:p-8" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
        <div className="grid gap-5">
          <Field id="name" label="Nom complet" error={errors.name}>
            <input id="lead-name" autoComplete="name" className={input} style={field("name")} value={lead.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field id="email" label="E-mail professionnel" error={errors.email}>
            <input id="lead-email" type="email" inputMode="email" autoComplete="email" className={input} style={field("email")} value={lead.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field id="phone" label="Téléphone / WhatsApp" hint="Pour être rappelé par un consultant" error={errors.phone}>
            <div className="flex gap-2">
              <select
                id="lead-country"
                aria-label="Indicatif pays"
                className="shrink-0 rounded-xl px-3 py-3 text-[15px] outline-none transition-shadow focus:ring-2 focus:ring-[#16171A]/80 cursor-pointer appearance-none"
                style={{ background: C.paper, border: `1.5px solid ${C.line}`, color: C.ink }}
                value={countryIso}
                onChange={(e) => setCountryIso(e.target.value)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.iso} value={c.iso}>
                    {`${c.flag} ${c.dial ? `+${c.dial}` : "+"} ${c.name}`}
                  </option>
                ))}
              </select>
              <input
                id="lead-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="6 12 34 56 78"
                className={`${input} min-w-0 flex-1`}
                style={field("phone")}
                value={lead.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>
          </Field>
          <Field id="role" label="Fonction" error={errors.role}>
            <select id="lead-role" className={`${input} appearance-none cursor-pointer`} style={field("role")} value={lead.role} onChange={(e) => set("role", e.target.value)}>
              <option value="">Choisir…</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>

          <fieldset>
            <legend className="flex items-baseline justify-between gap-2 text-[14px] font-semibold mb-2">
              Rendez-vous de restitution
              <span className="font-normal text-[12px]" style={{ color: C.muted }}>Présentiel {company.presence.summary}</span>
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["visio", "En visio"],
                  ["presentiel", "En présentiel"],
                  ["indifferent", "Indifférent"],
                ] as [RdvMode, string][]
              ).map(([v, label]) => {
                const active = lead.rdvMode === v;
                return (
                  <label
                    key={v}
                    className="text-center rounded-xl px-2 py-2.5 text-[14px] cursor-pointer transition-colors focus-within:ring-2"
                    style={{ background: active ? C.ink : C.paper, color: active ? "#fff" : C.ink, border: `1.5px solid ${active ? C.ink : C.line}` }}
                  >
                    <input type="radio" name="rdv" className="sr-only" checked={active} onChange={() => set("rdvMode", v)} />
                    {label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Field id="notes" label="Informations particulières" hint="Facultatif" error={errors.notes}>
            <textarea
              id="lead-notes"
              rows={4}
              maxLength={NOTES_MAX}
              placeholder="Contexte, contraintes, attentes, équipes ou sites concernés…"
              className={`${input} resize-y`}
              style={field("notes")}
              value={lead.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </Field>

          {/* Champ piège pour les robots, invisible pour les humains */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden />

          <div className="text-[13px] leading-relaxed" style={{ color: C.muted }}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                id="lead-consent"
                type="checkbox"
                checked={lead.consent}
                onChange={(e) => set("consent", e.target.checked)}
                className="mt-1 w-4 h-4 shrink-0 accent-[#16171A] cursor-pointer"
              />
              <span>J&apos;accepte que Blackwire me recontacte au sujet de ce diagnostic.</span>
            </label>
            <details className="ml-7 mt-1">
              <summary className="cursor-pointer underline underline-offset-2 w-fit" style={{ color: C.ink }}>
                En savoir plus
              </summary>
              <p className="mt-1">
                Vos informations servent uniquement à vous envoyer vos résultats et à vous recontacter au sujet de ce diagnostic, conformément à la loi 09-08 relative à la protection des données personnelles. Vous pouvez exercer vos droits d&apos;accès, de rectification et d&apos;opposition à tout moment (voir la{" "}
                <a href="/politique-confidentialite" target="_blank" className="underline underline-offset-2" style={{ color: C.ink }}>
                  politique de confidentialité
                </a>
                ).
              </p>
            </details>
            {errors.consent && <span className="block mt-1 ml-7 font-medium" style={{ color: "#B42318" }}>{errors.consent}</span>}
          </div>

          {status === "error" && (
            <p role="alert" className="rounded-xl px-4 py-3 text-[14px]" style={{ background: "#FEF3F2", color: "#B42318" }}>
              L&apos;envoi n&apos;a pas abouti. Vérifiez votre connexion et réessayez.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <GhostButton onClick={onBack}>Modifier mes réponses</GhostButton>
            <PrimaryButton type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Envoi…" : "Voir mes résultats"}
            </PrimaryButton>
          </div>
        </div>
      </form>
    </section>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={`lead-${id}`} className="flex items-baseline justify-between gap-2 text-[14px] font-semibold mb-1.5">
        {label}
        {hint && <span className="font-normal text-[12px]" style={{ color: C.muted }}>{hint}</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-[13px]" style={{ color: "#B42318" }}>
          {error}
        </p>
      )}
    </div>
  );
}

/* ───────────────────────── 5. Résultats ───────────────────────── */

function useCountUp(target: number, duration = 1200) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduce]);
  return reduce ? target : value;
}

const LEVEL_MESSAGE: Record<Level, string> = {
  1: "Le digital repose encore sur des initiatives individuelles. Les premiers chantiers apporteront des gains rapides et visibles.",
  2: "Les bases sont posées, mais restent partielles. Il s'agit maintenant de structurer et de relier ce qui existe.",
  3: "Vos pratiques sont définies et partagées. Le prochain palier : piloter par les indicateurs et automatiser.",
  4: "Votre organisation pilote son digital par la mesure. L'enjeu est d'industrialiser l'IA et d'optimiser en continu.",
  5: "Le digital est un avantage compétitif. L'enjeu est de garder l'avance et d'innover.",
};

const ZONE_VARIANT: Record<BenchmarkZone, RadarOverlay["variant"]> = { maroc: "primary", ue: "secondary" };

/** Échantillon du trait d'un repère, pour la légende. */
function DashSwatch({ zone }: { zone: BenchmarkZone }) {
  const variant = ZONE_VARIANT[zone];
  return (
    <svg width="26" height="8" aria-hidden className="shrink-0">
      <line x1="2" y1="4" x2="24" y2="4" stroke={overlayColor(variant, "dark")} strokeWidth={1.8} strokeDasharray={OVERLAY_DASH[variant]} strokeLinecap="round" />
    </svg>
  );
}

/**
 * Filtres des repères sous le radar, sur deux dimensions croisées :
 * la zone (Maroc, UE : activables séparément, jamais mélangées) et le périmètre
 * (global tous secteurs, ou le secteur du répondant). Un repère sectoriel non publié
 * n'est pas tracé : il est signalé comme tel.
 */
function BenchmarkControls({
  result,
  sectorLabel,
  zones,
  scope,
  marks,
  onToggle,
  onScope,
}: {
  result: RadarResult;
  sectorLabel: string;
  zones: Record<BenchmarkZone, boolean>;
  scope: BenchmarkScope;
  marks: ResolvedBenchmark[];
  onToggle: (z: BenchmarkZone) => void;
  onScope: (s: BenchmarkScope) => void;
}) {
  const shown = marks.filter((b) => b.set);
  const missing = marks.filter((b) => !b.set);
  const chip = (on: boolean) => ({
    background: on ? "rgba(245,243,238,0.08)" : "transparent",
    border: `1.5px solid ${on ? "rgba(245,243,238,0.7)" : "rgba(245,243,238,0.18)"}`,
    color: on ? "#F5F3EE" : "rgba(245,243,238,0.55)",
    outlineColor: C.gold,
  });
  const chipClass = "min-h-[44px] inline-flex items-center gap-2.5 rounded-full px-4 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";
  const label = "text-[12px] uppercase tracking-[0.14em] font-semibold";
  const sources = shown.flatMap((b) => b.set!.sources).filter((src, i, all) => all.findIndex((x) => x.url === src.url) === i);
  return (
    <div className="mt-6">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <p className={label} style={{ color: "rgba(245,243,238,0.55)" }}>Zone</p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Zone des repères">
            {ZONES.map((z) => (
              <button key={z.zone} type="button" aria-pressed={zones[z.zone]} onClick={() => onToggle(z.zone)} className={chipClass} style={chip(zones[z.zone])}>
                <DashSwatch zone={z.zone} />
                {z.short}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className={label} style={{ color: "rgba(245,243,238,0.55)" }}>Périmètre</p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Périmètre des repères">
            {(["global", "secteur"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                onClick={() => onScope(s)}
                className={chipClass}
                style={chip(scope === s)}
                title={s === "global" ? "Tous secteurs confondus" : sectorLabel}
              >
                {s === "global" ? "Global" : "Votre secteur"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {shown.length > 0 && (
        <table className="mt-5 w-full text-[13px] tabular-nums">
          <thead>
            <tr style={{ color: "rgba(245,243,238,0.55)" }}>
              <th scope="col" className="text-left font-semibold pb-2">Axe</th>
              <th scope="col" className="text-right font-semibold pb-2" style={{ color: C.gold }}>Vous</th>
              {shown.map((b) => (
                <th key={b.zone} scope="col" className="text-right font-semibold pb-2 pl-3">{b.short}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.axes.map((a) => (
              <tr key={a.axis} style={{ borderTop: "1px solid rgba(245,243,238,0.1)" }}>
                <th scope="row" className="text-left font-normal py-2" style={{ color: "rgba(245,243,238,0.8)" }}>{a.name}</th>
                <td className="text-right py-2 font-bold" style={{ color: C.gold }}>{Math.round(a.score)}</td>
                {shown.map((b) => (
                  <td key={b.zone} className="text-right py-2 pl-3 whitespace-nowrap" style={{ color: "rgba(245,243,238,0.8)" }} title={b.set!.axes[a.axis].note}>
                    {formatBenchmark(b.set!.axes[a.axis])}
                  </td>
                ))}
              </tr>
            ))}
            <tr style={{ borderTop: "1px solid rgba(245,243,238,0.25)" }}>
              <th scope="row" className="text-left font-semibold py-2">Score global</th>
              <td className="text-right py-2 font-bold" style={{ color: C.gold }}>{Math.round(result.globalScore)}</td>
              {shown.map((b) => (
                <td key={b.zone} className="text-right py-2 pl-3 whitespace-nowrap font-semibold" title={b.set!.global.note}>{formatBenchmark(b.set!.global)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      )}

      {missing.map((b) => (
        <p key={b.zone} className="mt-4 rounded-xl px-4 py-3 text-[13px] leading-relaxed" style={{ border: "1.5px dashed rgba(245,243,238,0.25)", color: "rgba(245,243,238,0.75)" }}>
          <strong className="text-white">Repère {b.label} : non publié.</strong> {b.pending}
        </p>
      ))}

      {shown.length > 0 && (
        <p className="mt-3 text-[12px] leading-relaxed" style={{ color: "rgba(245,243,238,0.5)" }}>
          Repères {shown.map((b) => b.label).join(" et ")}. Chaque axe est noté sur 100. « ≈ » signale une estimation avec sa fourchette, en attendant une donnée publiée. Sources :{" "}
          {sources.map((src, i) => (
            <span key={src.url}>
              {i > 0 && " · "}
              <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{src.name}</a>
            </span>
          ))}
          .
        </p>
      )}
    </div>
  );
}

function Results({ result, scope, name, phone, onRestart }: { result: RadarResult; scope: Scope; name: string; phone: string; onRestart: () => void }) {
  const score = useCountUp(result.globalScore);
  const sector = getSector(result.sectorId);
  const [pdfState, setPdfState] = useState<"idle" | "busy" | "error">("idle");
  const [zones, setZones] = useState<Record<BenchmarkZone, boolean>>({ maroc: true, ue: false });
  const [benchScope, setBenchScope] = useState<BenchmarkScope>("global");
  const activeZones = ZONES.map((z) => z.zone).filter((z) => zones[z]);
  const marks = activeZones.map((z) => resolveBenchmark(z, benchScope, sector.id, sector.label));
  const overlays: RadarOverlay[] = marks.flatMap((b) =>
    b.set ? [{ id: b.zone, label: b.label, scores: result.axes.map((a) => b.set!.axes[a.axis].value), variant: ZONE_VARIANT[b.zone] }] : [],
  );
  const topOffer = result.offers[0].offer;
  const firstName = name.split(" ")[0];

  const downloadPdf = async () => {
    setPdfState("busy");
    try {
      const { downloadRadarPdf } = await import("@/lib/radar/pdf");
      await downloadRadarPdf(result, name, activeZones, benchScope, scope);
      setPdfState("idle");
    } catch {
      setPdfState("error");
    }
  };

  return (
    <>
      {/* Cockpit : fond nuit, le radar au centre */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(55% 60% at 30% 45%, rgba(239,191,4,0.09), transparent 70%)" }} />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 items-center">
          <div className="max-w-[500px] w-full mx-auto order-2 lg:order-1">
            <RadarChart
              data={result.axes.map((a) => ({ label: AXES.find((x) => x.id === a.axis)!.short, score: a.score }))}
              overlays={overlays}
              tone="dark"
              title="Votre radar de maturité digitale"
            />
            <BenchmarkControls
              result={result}
              sectorLabel={sector.label}
              zones={zones}
              scope={benchScope}
              marks={marks}
              onToggle={(z) => setZones((prev) => ({ ...prev, [z]: !prev[z] }))}
              onScope={setBenchScope}
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-[13px] uppercase tracking-[0.16em] font-semibold" style={{ color: C.gold }}>
              Résultats de {firstName}
            </p>
            <div className="mt-4 flex items-end gap-3">
              <span className="text-[88px] sm:text-[104px] font-bold leading-[0.9] tracking-[-0.05em] tabular-nums" style={{ color: C.gold }}>
                {Math.round(score)}
              </span>
              <span className="text-2xl pb-3" style={{ color: "rgba(245,243,238,0.5)" }}>
                /100
              </span>
            </div>
            <p className="mt-3 text-xl font-semibold tracking-[-0.02em]">
              Niveau {result.globalLevel} · {result.globalLevelName}
            </p>
            <p className="mt-1 text-[14px]" style={{ color: "rgba(245,243,238,0.6)" }}>
              Périmètre : {scopeLabel(scope)}
            </p>
            {/* Échelle de maturité */}
            <div className="mt-5 grid grid-cols-5 gap-1.5 max-w-md" aria-hidden>
              {MATURITY_LEVELS.map((l) => (
                <div key={l.level}>
                  <div className="h-1.5 rounded-full" style={{ background: l.level <= result.globalLevel ? C.gold : "rgba(255,255,255,0.12)" }} />
                  <p className="mt-1.5 text-[11px]" style={{ color: l.level === result.globalLevel ? "#F5F3EE" : "rgba(245,243,238,0.4)" }}>
                    {l.name}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-[16px] leading-relaxed max-w-lg" style={{ color: "rgba(245,243,238,0.75)" }}>
              {adaptText(LEVEL_MESSAGE[result.globalLevel], scope)}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <PrimaryButton onClick={downloadPdf} disabled={pdfState === "busy"}>
                {pdfState === "busy" ? "Préparation du PDF…" : "Télécharger le rapport PDF"}
              </PrimaryButton>
              {pdfState === "error" && <span className="text-[13px]" style={{ color: "#FDA29B" }}>Le PDF n&apos;a pas pu être généré. Réessayez.</span>}
            </div>
            <div className="mt-8 flex items-start gap-3 rounded-xl p-4 max-w-lg" style={{ background: "rgba(239,191,4,0.08)", border: "1px solid rgba(239,191,4,0.25)" }}>
              <span className="mt-1 w-2 h-2 rounded-full shrink-0 animate-pulse" style={{ background: C.gold }} />
              <p className="text-[14px] leading-relaxed" style={{ color: "rgba(245,243,238,0.85)" }}>
                <strong className="text-white">Un consultant Blackwire vous rappelle sous 48&nbsp;h</strong>
                {phone ? <> au <span className="whitespace-nowrap">{phone}</span></> : ""} pour lire ce radar avec vous et définir votre premier chantier.
                <span className="block mt-2">
                  Envie d&apos;aller plus vite ?{" "}
                  <a href={whatsappUrl(`Bonjour Blackwire, je viens de faire mon Radar Digital (score ${Math.round(result.globalScore)}/100). J'aimerais en parler.`)} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2" style={{ color: C.gold }}>
                    Écrivez-nous sur WhatsApp
                  </a>{" "}
                  ou appelez le <a href={`tel:${company.phone.e164}`} className="whitespace-nowrap font-semibold" style={{ color: "#F5F3EE" }}>{company.phone.display}</a>.
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Lecture détaillée : fond ivoire */}
      <section style={{ background: C.ivory, color: C.ink }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">Détail par axe</h2>
          <div className="mt-8 grid md:grid-cols-2 gap-4">
            {result.axes.map((a, i) => (
              <motion.article
                key={a.axis}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease, delay: 0.3 + i * 0.06 }}
                className={`rounded-2xl p-6 ${i === result.axes.length - 1 && result.axes.length % 2 === 1 ? "md:col-span-2" : ""}`}
                style={{ background: C.paper, border: `1px solid ${C.line}` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-[17px] font-semibold tracking-[-0.02em] leading-snug">{a.name}</h3>
                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold tabular-nums leading-none">
                      {Math.round(a.score)}
                      <span className="text-[13px] font-normal" style={{ color: C.muted }}>
                        /100
                      </span>
                    </p>
                    <p className="text-[12px] mt-1" style={{ color: C.goldDeep }}>
                      {a.levelName} · poids {Math.round(a.weight * 100)}&nbsp;%
                    </p>
                  </div>
                </div>
                <div className="mt-4 h-2 rounded-full overflow-hidden" style={{ background: C.ivory }}>
                  <motion.div className="h-full rounded-full" style={{ background: C.gold }} initial={{ width: 0 }} animate={{ width: `${Math.max(a.score, 2)}%` }} transition={{ duration: 0.9, ease, delay: 0.4 + i * 0.06 }} />
                </div>
                <ul className="mt-5 space-y-2.5">
                  {a.criteria.map((c) => {
                    const tag = c.questionId === a.weakest.questionId && a.weakest.level < a.strongest.level ? "À renforcer" : c.questionId === a.strongest.questionId && a.weakest.level < a.strongest.level ? "Point fort" : null;
                    return (
                      <li key={c.questionId} className="flex items-center justify-between gap-3 text-[14px]">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{c.criterion}</span>
                          {tag && (
                            <span
                              className="shrink-0 text-[11px] font-semibold rounded-full px-2 py-0.5"
                              style={tag === "Point fort" ? { background: "#ECFDF3", color: "#067647" } : { background: "#FEF6E0", color: C.goldDeep }}
                            >
                              {tag}
                            </span>
                          )}
                        </span>
                        <span className="flex gap-1 shrink-0" aria-label={`Niveau ${c.level} sur 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span key={n} className="w-2.5 h-2.5 rounded-full" style={{ background: n <= c.level ? C.ink : C.line }} />
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </motion.article>
            ))}
          </div>

          {/* Feuille de route */}
          <div className="mt-20 grid lg:grid-cols-[1fr_1.6fr] gap-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">Votre feuille de route prioritaire</h2>
              <p className="mt-4 text-[15px] leading-relaxed" style={{ color: C.muted }}>
                Les actions sont classées selon l&apos;écart à combler, le poids de l&apos;axe dans votre secteur ({sector.label.toLowerCase()}) et la rapidité des gains.
              </p>
            </div>
            {result.roadmap.length === 0 ? (
              <p className="rounded-2xl p-6 text-[15px]" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                Tous vos critères sont au niveau maximal. L&apos;enjeu est désormais de maintenir l&apos;avance : parlons-en lors du rendez-vous.
              </p>
            ) : (
              <ol className="space-y-3">
                {result.roadmap.map((item, i) => (
                  <li key={item.questionId} className="rounded-2xl p-5 flex gap-4" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                    <span className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-bold" style={{ background: C.gold, color: "#000" }}>
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[16px] tracking-[-0.01em]">{adaptText(item.title, scope)}</h3>
                      <p className="mt-1 text-[14px] leading-relaxed" style={{ color: C.muted }}>
                        {adaptText(item.detail, scope)}
                      </p>
                      <p className="mt-2.5 flex flex-wrap gap-2 text-[12px]">
                        <span className="rounded-full px-2.5 py-1" style={{ background: C.ivory }}>
                          {item.horizon}
                        </span>
                        <span className="rounded-full px-2.5 py-1" style={{ background: C.ivory }}>
                          {OFFERS[item.offer].name}
                        </span>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Parcours d'accompagnement */}
          <div className="mt-20">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">Votre parcours avec Blackwire</h2>
            <div className="mt-8 grid md:grid-cols-2 xl:grid-cols-4 gap-4">
              {(Object.keys(OFFERS) as OfferId[]).map((id) => {
                const o = OFFERS[id];
                const rec = id === topOffer;
                return (
                  <div key={id} className="rounded-2xl p-6 relative" style={{ background: rec ? C.night : C.paper, color: rec ? "#F5F3EE" : C.ink, border: `1px solid ${rec ? C.night : C.line}` }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold tabular-nums" style={{ color: rec ? C.gold : C.goldDeep }}>
                        Étape {o.step}
                      </span>
                      {rec && (
                        <span className="text-[11px] font-semibold rounded-full px-2.5 py-1" style={{ background: C.gold, color: "#000" }}>
                          Prioritaire pour vous
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-[18px] font-semibold tracking-[-0.02em]">{o.name}</h3>
                    <p className="mt-2 text-[14px] leading-relaxed" style={{ color: rec ? "rgba(245,243,238,0.72)" : C.muted }}>
                      {o.promise}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Méthodologie */}
          <details className="mt-16 rounded-2xl p-6 group" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
            <summary className="cursor-pointer font-semibold text-[15px] list-none flex items-center justify-between">
              Méthodologie et référentiels
              <span className="transition-transform group-open:rotate-45 text-xl leading-none" aria-hidden>
                +
              </span>
            </summary>
            <div className="mt-4 text-[14px] leading-relaxed space-y-3" style={{ color: C.muted }}>
              <p>
                {QUESTIONS.length} critères répartis sur {AXES.length} axes, chacun évalué sur une échelle de maturité à 5 niveaux inspirée du CMMI. Score d&apos;un critère = (niveau − 1) / 4 × 100 ; score d&apos;un axe = moyenne de ses critères ; score global = moyenne des axes pondérée selon votre secteur.
              </p>
              <p>
                Pondération « {sector.label} » : {AXES.map((a) => `${a.name} ${Math.round(sector.weights[a.id] * 100)} %`).join(" · ")}. {sector.rationale}
              </p>
              <ul className="list-disc pl-5 space-y-1">
                {REFERENCES.map((r) => (
                  <li key={r.id}>
                    <strong style={{ color: C.ink }}>{r.name}</strong>, {r.publisher}. {r.scope}
                  </li>
                ))}
              </ul>
              <p>Il s&apos;agit d&apos;une auto-évaluation déclarative : elle donne une orientation fiable, que l&apos;audit digital vient confirmer sur le terrain.</p>
            </div>
          </details>

          <div className="mt-10 flex justify-center">
            <GhostButton onClick={onRestart}>Refaire le diagnostic</GhostButton>
          </div>
        </div>
      </section>
    </>
  );
}
