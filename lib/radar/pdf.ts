/**
 * Rapport PDF brandé du Radar Digital, généré dans le navigateur.
 * jsPDF est importé dynamiquement : il n'est téléchargé que si l'utilisateur clique.
 */
import { AXES, MATURITY_LEVELS, OFFERS, REFERENCES, FRAMEWORK_VERSION, QUESTIONS } from "./framework.ts";
import { getSector, type RadarResult } from "./scoring.ts";
import { DEFAULT_SCOPE, adaptText, scopeLabel, type Scope } from "./scope.ts";
import { resolveBenchmark, type BenchmarkScope, type BenchmarkZone } from "./benchmarks.ts";
import { company } from "../../config/company.ts";

/** Les polices standard du PDF n'acceptent que le jeu Latin-1/WinAnsi : on normalise la typographie. */
function t(s: string): string {
  return s
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[–—]/g, "-")
    .replace(/→/g, "->")
    .replace(/œ/g, "oe")
    .replace(/≈/g, "~")
    .replace(/ | /g, " ");
}

type RGB = [number, number, number];
const GOLD: RGB = [239, 191, 4];
const GOLD_DEEP: RGB = [138, 109, 0];
const INK: RGB = [22, 23, 26];
const MUTED: RGB = [107, 110, 118];
const LINE: RGB = [228, 224, 214];
const NIGHT: RGB = [11, 12, 14];
const IVORY: RGB = [247, 245, 240];

/** `zones` et `benchScope` : repères activés à l'écran au moment du téléchargement ; `scope` : périmètre évalué (entreprise ou département). */
export async function downloadRadarPdf(
  result: RadarResult,
  recipientName: string,
  zones: BenchmarkZone[] = [],
  benchScope: BenchmarkScope = "global",
  scope: Scope = DEFAULT_SCOPE,
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const H = 297;
  const M = 16;
  const sector = getSector(result.sectorId);
  const date = new Date().toLocaleDateString("fr-MA", { day: "2-digit", month: "long", year: "numeric" });

  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const draw = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (style: "normal" | "bold", size: number) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };
  const footer = (page: number) => {
    draw(LINE);
    doc.setLineWidth(0.2);
    doc.line(M, H - 14, W - M, H - 14);
    font("normal", 7.5);
    color(MUTED);
    doc.text(t(`Radar Digital Blackwire - référentiel v${FRAMEWORK_VERSION} - ${date} - ${company.domain}`), M, H - 9);
    doc.text(`${page}/2`, W - M, H - 9, { align: "right" });
  };

  // ───────────────────────── Page 1 ─────────────────────────
  fill(NIGHT);
  doc.rect(0, 0, W, 124, "F");

  font("bold", 11);
  color(GOLD);
  doc.text("BLACKWIRE", M, 18);
  font("normal", 8.5);
  color([200, 198, 192]);
  doc.text(t("Radar Digital - rapport de maturité"), W - M, 18, { align: "right" });

  font("bold", 20);
  color([245, 243, 238]);
  doc.text(t(`Résultats de ${recipientName}`), M, 34);
  font("normal", 9.5);
  color([200, 198, 192]);
  doc.text(t(`Secteur : ${sector.label}  -  Périmètre : ${scopeLabel(scope)}  -  ${date}`), M, 41);

  // Score global
  font("bold", 44);
  color(GOLD);
  doc.text(String(Math.round(result.globalScore)), M, 72);
  const scoreW = doc.getTextWidth(String(Math.round(result.globalScore)));
  font("normal", 12);
  color([200, 198, 192]);
  doc.text("/100", M + scoreW + 2, 72);
  font("bold", 13);
  color([245, 243, 238]);
  doc.text(t(`Niveau ${result.globalLevel} - ${result.globalLevelName}`), M, 82);
  font("normal", 9);
  color([200, 198, 192]);
  const levelSummary = MATURITY_LEVELS[result.globalLevel - 1].summary;
  doc.text(doc.splitTextToSize(t(levelSummary), 78), M, 89);

  // Radar
  const cx = 143;
  const cy = 72;
  const R = 32;
  const n = result.axes.length;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number): [number, number] => [cx + (v / 100) * R * Math.cos(ang(i)), cy + (v / 100) * R * Math.sin(ang(i))];
  doc.setLineWidth(0.2);
  draw([70, 72, 78]);
  for (const v of [20, 40, 60, 80, 100]) {
    for (let i = 0; i < n; i++) {
      const a = pt(i, v);
      const b = pt((i + 1) % n, v);
      doc.line(a[0], a[1], b[0], b[1]);
    }
  }
  for (let i = 0; i < n; i++) {
    const p = pt(i, 100);
    doc.line(cx, cy, p[0], p[1]);
  }
  const poly = result.axes.map((a, i) => pt(i, Math.max(a.score, 4)));
  const deltas = poly.slice(1).map((p, i) => [p[0] - poly[i][0], p[1] - poly[i][1]]);
  fill([92, 76, 14]);
  draw(GOLD);
  doc.setLineWidth(0.7);
  doc.lines(deltas, poly[0][0], poly[0][1], [1, 1], "FD", true);
  fill(GOLD);
  for (const p of poly) doc.circle(p[0], p[1], 0.9, "F");

  // Repères activés : contours en tirets (Maroc) ou pointillés (UE), comme à l'écran
  const resolved = zones.map((z) => resolveBenchmark(z, benchScope, sector.id, sector.label));
  const marks = resolved.flatMap((b) => (b.set ? [{ ...b, set: b.set }] : []));
  const style: Record<BenchmarkZone, { color: RGB; dash: number[] }> = {
    maroc: { color: [245, 243, 238], dash: [1.6, 1.1] },
    ue: { color: [160, 158, 152], dash: [0.35, 1] },
  };
  doc.setLineWidth(0.35);
  for (const b of marks) {
    const pts = result.axes.map((a, i) => pt(i, Math.max(b.set.axes[a.axis].value, 4)));
    draw(style[b.zone].color);
    doc.setLineDashPattern(style[b.zone].dash, 0);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      doc.line(a[0], a[1], c[0], c[1]);
    }
  }
  if (marks.length > 0) {
    let lx = cx - 36;
    font("normal", 7);
    for (const b of marks) {
      draw(style[b.zone].color);
      doc.setLineDashPattern(style[b.zone].dash, 0);
      doc.line(lx, 118, lx + 7, 118);
      color([200, 198, 192]);
      doc.text(t(`Repère ${b.short} : ${b.set.global.status === "lu" ? "" : "~"}${Math.round(b.set.global.value)}/100`), lx + 9, 119);
      lx += 40;
    }
  }
  doc.setLineDashPattern([], 0);
  font("bold", 7.5);
  result.axes.forEach((a, i) => {
    const p = pt(i, 128);
    const cos = Math.cos(ang(i));
    const align = Math.abs(cos) < 0.2 ? "center" : cos > 0 ? "left" : "right";
    color([245, 243, 238]);
    const short = AXES.find((x) => x.id === a.axis)!.short;
    doc.text(t(short), p[0], p[1], { align });
    color(GOLD);
    doc.text(`${Math.round(a.score)}`, p[0], p[1] + 3.6, { align });
  });

  // Scores par axe
  let y = 134;
  font("bold", 12);
  color(INK);
  doc.text(t("Détail par axe"), M, y);
  y += 8;
  for (const a of result.axes) {
    font("bold", 10);
    color(INK);
    doc.text(t(a.name), M, y);
    font("normal", 9);
    color(MUTED);
    doc.text(t(`${Math.round(a.score)}/100 - ${a.levelName} - poids ${Math.round(a.weight * 100)} %`), W - M, y, { align: "right" });
    y += 4;
    fill(IVORY);
    doc.roundedRect(M, y, W - 2 * M, 2.6, 1.3, 1.3, "F");
    fill(GOLD);
    doc.roundedRect(M, y, Math.max(2.6, ((W - 2 * M) * a.score) / 100), 2.6, 1.3, 1.3, "F");
    y += 6.5;
    // Critères sur deux colonnes, pour que les 5 axes tiennent sur la page.
    font("normal", 8.5);
    const colW = (W - 2 * M) / 2;
    a.criteria.forEach((c, k) => {
      const x = M + (k % 2) * colW;
      const yy = y + Math.floor(k / 2) * 4.4;
      color(INK);
      doc.text(t(c.criterion), x + 3, yy);
      color(MUTED);
      doc.text(t(`niveau ${c.level}/5`), x + colW - (k % 2 === 0 ? 6 : 0), yy, { align: "right" });
    });
    y += Math.ceil(a.criteria.length / 2) * 4.4 + 4;
  }
  footer(1);

  // ───────────────────────── Page 2 ─────────────────────────
  doc.addPage();
  y = 22;
  font("bold", 16);
  color(INK);
  doc.text(t("Votre feuille de route prioritaire"), M, y);
  y += 6;
  font("normal", 9);
  color(MUTED);
  doc.text(t("Actions classées par impact attendu, selon vos réponses et la pondération de votre secteur."), M, y);
  y += 9;

  if (result.roadmap.length === 0) {
    font("normal", 10);
    color(INK);
    doc.text(t("Tous vos critères sont au niveau maximal : l'enjeu est désormais de maintenir l'avance."), M, y);
    y += 10;
  }
  result.roadmap.forEach((item, i) => {
    const detail = doc.splitTextToSize(t(item.detail), W - 2 * M - 14);
    const h = 12 + detail.length * 4.2;
    fill(IVORY);
    doc.roundedRect(M, y, W - 2 * M, h, 2, 2, "F");
    fill(GOLD);
    doc.circle(M + 6, y + 6.5, 3.4, "F");
    font("bold", 9);
    color(NIGHT);
    doc.text(String(i + 1), M + 6, y + 7.7, { align: "center" });
    font("bold", 10.5);
    color(INK);
    doc.text(t(adaptText(item.title, scope)), M + 13, y + 7.5);
    font("normal", 8);
    color(GOLD_DEEP);
    doc.text(t(`${item.horizon}  -  ${OFFERS[item.offer].name}`), W - M - 4, y + 7.5, { align: "right" });
    font("normal", 9);
    color(MUTED);
    doc.text(detail, M + 13, y + 13);
    y += h + 3;
  });

  y += 4;
  font("bold", 12);
  color(INK);
  doc.text(t("Comment Blackwire vous accompagne"), M, y);
  y += 7;
  // Offres sur deux colonnes, dans l'ordre du parcours.
  const offers = Object.values(OFFERS).sort((a, b) => a.step - b.step);
  const offW = (W - 2 * M - 6) / 2;
  for (let k = 0; k < offers.length; k += 2) {
    let rowH = 0;
    offers.slice(k, k + 2).forEach((o, j) => {
      const x = M + j * (offW + 6);
      font("bold", 10);
      color(INK);
      doc.text(t(`${o.step}. ${o.name}`), x, y);
      font("normal", 8.5);
      color(MUTED);
      const lines = doc.splitTextToSize(t(o.promise), offW);
      doc.text(lines, x, y + 4.6);
      rowH = Math.max(rowH, 4.6 + lines.length * 3.9);
    });
    y += rowH + 3.5;
  }

  // Encadré de rappel
  y += 2;
  fill(NIGHT);
  doc.roundedRect(M, y, W - 2 * M, 20, 2, 2, "F");
  font("bold", 11);
  color(GOLD);
  doc.text(t("Un consultant Blackwire vous rappelle sous 48 h"), M + 6, y + 8.5);
  font("normal", 9);
  color([220, 218, 212]);
  doc.text(t(`En visio ou en présentiel ${company.presence.summary}.  ${company.phone.display} (appel et WhatsApp)  -  ${company.email}`), M + 6, y + 14.5);
  y += 26;

  // Méthodologie
  font("bold", 10);
  color(INK);
  doc.text(t("Méthodologie"), M, y);
  y += 5;
  font("normal", 8);
  color(MUTED);
  const method = t(
    `${QUESTIONS.length} critères répartis sur ${AXES.length} axes, chacun évalué sur une échelle de maturité à 5 niveaux (CMMI). ` +
      `Score d'un critère = (niveau - 1) / 4 x 100 ; score d'un axe = moyenne de ses critères ; ` +
      `score global = moyenne pondérée selon le secteur (${sector.label} : ` +
      AXES.map((a) => `${a.short} ${Math.round(sector.weights[a.id] * 100)} %`).join(", ") +
      `). Auto-évaluation déclarative : elle donne une orientation, pas un audit.`,
  );
  const mLines = doc.splitTextToSize(method, W - 2 * M);
  doc.text(mLines, M, y);
  y += mLines.length * 3.8 + 3;
  font("normal", 7.5);
  const refs = doc.splitTextToSize(t(`Référentiels : ${REFERENCES.map((r) => `${r.name} (${r.publisher})`).join(" ; ")}.`), W - 2 * M);
  doc.text(refs, M, y);
  y += refs.length * 3.4;
  if (resolved.length > 0) {
    const benchSources = marks.flatMap((b) => b.set.sources).filter((src, i, all) => all.findIndex((x) => x.url === src.url) === i);
    const parts: string[] = [];
    if (marks.length > 0) {
      parts.push(
        `Repères (${marks.map((b) => b.label).join(" ; ")}) : chaque axe est noté sur 100. ` +
          `Les valeurs précédées de ~ sont des estimations Blackwire, en attendant une donnée publiée. ` +
          `Sources : ${benchSources.map((src) => src.name).join(" ; ")}.`,
      );
    }
    for (const b of resolved.filter((r) => !r.set)) parts.push(`Repère ${b.label} : non publié. ${b.pending}`);
    const bench = doc.splitTextToSize(t(parts.join(" ")), W - 2 * M);
    doc.text(bench, M, y + 1.5);
    y += bench.length * 3.4 + 1.5;
  }
  footer(2);

  const slug = recipientName.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "resultats";
  doc.save(`radar-digital-blackwire-${slug}.pdf`);
}
