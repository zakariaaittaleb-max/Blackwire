/**
 * Moteur de calcul du Radar Digital. Fonctions pures, sans dépendance au navigateur :
 * le même code tourne côté client (affichage) et côté serveur (recalcul de confiance).
 *
 * Méthode :
 *   - Chaque réponse est un niveau de 1 à 5.
 *   - Score d'un critère sur 100 = (niveau − 1) / 4 × 100. Le niveau 1 vaut 0, le niveau 5 vaut 100.
 *   - Score d'un axe = moyenne des scores de ses critères.
 *   - Score global = moyenne des axes, pondérée selon le secteur.
 *   - Niveau de maturité : 0–19 Initial, 20–39 Géré, 40–59 Défini, 60–79 Mesuré, 80–100 Optimisé.
 */
import {
  AXES,
  MATURITY_LEVELS,
  OFFERS,
  QUESTIONS,
  SECTORS,
  type AxisId,
  type Horizon,
  type Level,
  type OfferId,
  type Question,
} from "./framework.ts";
import type { Positioning } from "./benchmark.ts";

export type Answers = Record<string, Level>;

export interface CriterionResult {
  questionId: string;
  criterion: string;
  level: Level;
  score: number;
}

export interface AxisResult {
  axis: AxisId;
  name: string;
  score: number;
  level: Level;
  levelName: string;
  weight: number;
  criteria: CriterionResult[];
  strongest: CriterionResult;
  weakest: CriterionResult;
}

export interface RoadmapItem {
  questionId: string;
  axis: AxisId;
  title: string;
  detail: string;
  horizon: Horizon;
  offer: OfferId;
  currentLevel: Level;
  priority: number;
}

export interface RadarResult {
  sectorId: string;
  globalScore: number;
  globalLevel: Level;
  globalLevelName: string;
  axes: AxisResult[];
  roadmap: RoadmapItem[];
  /** Offres classées par pertinence (axes les plus faibles en premier). */
  offers: { offer: OfferId; relevance: number }[];
  /** Positionnement face au secteur, ajouté par le serveur (absent de l'aperçu côté navigateur). */
  positioning?: Positioning;
}

export function levelToScore(level: Level): number {
  return ((level - 1) / 4) * 100;
}

export function scoreToLevel(score: number): Level {
  if (score >= 80) return 5;
  if (score >= 60) return 4;
  if (score >= 40) return 3;
  if (score >= 20) return 2;
  return 1;
}

export function levelName(level: Level): string {
  return MATURITY_LEVELS[level - 1].name;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function isLevel(value: unknown): value is Level {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

/** Renvoie la liste des questions sans réponse valide (vide si tout est complet). */
export function missingAnswers(answers: Record<string, unknown>): string[] {
  return QUESTIONS.filter((q) => !isLevel(answers[q.id])).map((q) => q.id);
}

export function getSector(sectorId: string) {
  return SECTORS.find((s) => s.id === sectorId) ?? SECTORS[SECTORS.length - 1];
}

/**
 * Priorité d'une action = poids de l'axe × écart au niveau 5 × bonus « quick win ».
 * Les actions à court terme (0-3 mois) sont favorisées, à écart égal.
 */
function actionPriority(q: Question, level: Level, weight: number): number {
  const gap = 5 - level;
  const quickWin = q.action.horizon === "0-3 mois" ? 1.15 : 1;
  return round1(weight * gap * quickWin * 100);
}

export function computeRadar(answers: Answers, sectorId: string): RadarResult {
  const missing = missingAnswers(answers);
  if (missing.length > 0) {
    throw new Error(`Réponses manquantes : ${missing.join(", ")}`);
  }

  const sector = getSector(sectorId);

  const axes: AxisResult[] = AXES.map((axis) => {
    const criteria: CriterionResult[] = QUESTIONS.filter((q) => q.axis === axis.id).map((q) => ({
      questionId: q.id,
      criterion: q.criterion,
      level: answers[q.id],
      score: levelToScore(answers[q.id]),
    }));
    const score = round1(criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length);
    const level = scoreToLevel(score);
    // Tri stable : en cas d'égalité, l'ordre du référentiel est conservé.
    const sorted = [...criteria].sort((a, b) => a.score - b.score);
    return {
      axis: axis.id,
      name: axis.name,
      score,
      level,
      levelName: levelName(level),
      weight: sector.weights[axis.id],
      criteria,
      weakest: sorted[0],
      strongest: sorted[sorted.length - 1],
    };
  });

  const globalScore = round1(axes.reduce((sum, a) => sum + a.score * a.weight, 0));
  const globalLevel = scoreToLevel(globalScore);

  // Feuille de route : les 5 actions les plus prioritaires, au plus 2 par axe,
  // sur les critères qui ne sont pas déjà au niveau 5.
  const candidates: RoadmapItem[] = QUESTIONS.filter((q) => answers[q.id] < 5)
    .map((q) => ({
      questionId: q.id,
      axis: q.axis,
      title: q.action.title,
      detail: q.action.detail,
      horizon: q.action.horizon,
      offer: q.action.offer,
      currentLevel: answers[q.id],
      priority: actionPriority(q, answers[q.id], sector.weights[q.axis]),
    }))
    .sort((a, b) => b.priority - a.priority);

  const perAxis: Partial<Record<AxisId, number>> = {};
  const roadmap: RoadmapItem[] = [];
  for (const item of candidates) {
    if (roadmap.length >= 5) break;
    const count = perAxis[item.axis] ?? 0;
    if (count >= 2) continue;
    perAxis[item.axis] = count + 1;
    roadmap.push(item);
  }

  // Pertinence de chaque offre = écart moyen (pondéré) au score maximal sur les axes
  // qu'elle couvre. C'est une moyenne : une offre couvrant deux axes n'est pas avantagée.
  const offers = (Object.keys(OFFERS) as OfferId[])
    .map((offer) => {
      const related = axes.filter((r) => AXES.find((a) => a.id === r.axis)!.offer === offer);
      const totalWeight = related.reduce((sum, r) => sum + r.weight, 0);
      const gap = related.reduce((sum, r) => sum + (100 - r.score) * r.weight, 0) / (totalWeight || 1);
      return { offer, relevance: round1(gap) };
    })
    .sort((a, b) => b.relevance - a.relevance);

  return {
    sectorId: sector.id,
    globalScore,
    globalLevel,
    globalLevelName: levelName(globalLevel),
    axes,
    roadmap,
    offers,
  };
}
