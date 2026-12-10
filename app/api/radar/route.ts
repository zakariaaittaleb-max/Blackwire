import { NextResponse } from "next/server";
import { processLead, type RadarSummary } from "@/lib/leads";
import { AXES, COMPANY_SIZES, FRAMEWORK_VERSION, OFFERS, QUESTIONS } from "@/lib/radar/framework";
import { computeRadar, getSector, type RadarResult } from "@/lib/radar/scoring";
import { adaptText, scopeLabel } from "@/lib/radar/scope";
import { parseSubmission, sectorDisplayLabel, type Submission } from "@/lib/radar/validation";

/** Récapitulatif transmis à l'Edge Function (qui rend l'e-mail et la piste Odoo). */
function radarSummary(sub: Submission, result: RadarResult): RadarSummary {
  const sector = getSector(sub.sectorId);
  const topOffer = result.offers[0].offer;
  return {
    sectorId: sub.sectorId,
    sizeId: sub.sizeId,
    sectorLabel: sectorDisplayLabel(sector.label, sub.sectorId, sub.sectorOther),
    sectorOther: sub.sectorOther,
    sizeLabel: COMPANY_SIZES.find((s) => s.id === sub.sizeId)?.label ?? sub.sizeId,
    scope: { type: sub.scope.type, name: sub.scope.name, label: scopeLabel(sub.scope) },
    frameworkVersion: FRAMEWORK_VERSION,
    globalScore: result.globalScore,
    globalLevel: result.globalLevel,
    globalLevelName: result.globalLevelName,
    axes: result.axes.map((a) => ({ id: a.axis, name: a.name, score: a.score, levelName: a.levelName })),
    roadmap: result.roadmap.map((r) => ({
      questionId: r.questionId,
      title: adaptText(r.title, sub.scope),
      horizon: r.horizon,
      offerName: OFFERS[r.offer].name,
    })),
    answers: QUESTIONS.map((q) => ({ id: q.id, criterion: q.criterion, level: sub.answers[q.id] })),
    topOffer,
    topOfferName: OFFERS[topOffer].name,
    weightsText: AXES.map((a) => `${a.short} ${Math.round(sector.weights[a.id] * 100)} %`).join(", "),
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  // Champ piège invisible : un humain ne le remplit jamais.
  if (typeof body === "object" && body !== null && (body as Record<string, unknown>).website) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const parsed = parseSubmission(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: "Certains champs sont invalides.", fields: parsed.errors }, { status: 400 });
  }

  const submission = parsed.value;
  const { lead } = submission;
  // Le score est toujours recalculé ici : on ne fait pas confiance à celui du navigateur.
  const result = computeRadar(submission.answers, submission.sectorId);

  // Un échec d'un canal ne prive pas le visiteur de ses résultats : il est journalisé
  // et noté sur le lead en base.
  const outcome = await processLead({
    source: "radar",
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    role: lead.role,
    rdvMode: lead.rdvMode,
    message: lead.notes || undefined,
    consent: lead.consent,
    radar: radarSummary(submission, result),
  });

  return NextResponse.json({ ok: true, result, delivered: outcome.received }, { status: 200 });
}
