import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { contactConfig } from "@/config/contact";
import { AXES, COMPANY_SIZES, OFFERS, QUESTIONS } from "@/lib/radar/framework";
import { computeRadar, getSector, type RadarResult } from "@/lib/radar/scoring";
import { parseSubmission, type Submission } from "@/lib/radar/validation";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const RDV_LABEL = { visio: "Visio", presentiel: "Présentiel", indifferent: "Indifférent" } as const;

function leadEmailHtml(sub: Submission, result: RadarResult): string {
  const sector = getSector(sub.sectorId);
  const size = COMPANY_SIZES.find((s) => s.id === sub.sizeId)?.label ?? sub.sizeId;
  const e = escapeHtml;
  const axesRows = result.axes
    .map(
      (a) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">${e(a.name)}</td>` +
        `<td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right"><strong>${Math.round(a.score)}</strong>/100 · ${e(a.levelName)}</td></tr>`,
    )
    .join("");
  const answersRows = QUESTIONS.map(
    (q) =>
      `<tr><td style="padding:4px 10px;color:#666">${q.id}</td><td style="padding:4px 10px">${e(q.criterion)}</td>` +
      `<td style="padding:4px 10px;text-align:right">${sub.answers[q.id]}/5</td></tr>`,
  ).join("");
  const roadmap = result.roadmap.map((r) => `<li>${e(r.title)} <span style="color:#8A6D00">(${e(r.horizon)} · ${e(OFFERS[r.offer].name)})</span></li>`).join("");

  return `
  <div style="font-family:Arial,sans-serif;color:#16171A;max-width:640px">
    <h2 style="margin:0 0 4px">Nouveau Radar Digital — à rappeler sous 48 h</h2>
    <p style="margin:0 0 16px;color:#666">Score global <strong style="color:#16171A">${Math.round(result.globalScore)}/100</strong> · niveau ${result.globalLevel} (${e(result.globalLevelName)})</p>
    <table style="border-collapse:collapse;margin-bottom:16px">
      <tr><td style="padding:3px 12px 3px 0;color:#666">Nom</td><td><strong>${e(sub.lead.name)}</strong></td></tr>
      <tr><td style="padding:3px 12px 3px 0;color:#666">Fonction</td><td>${e(sub.lead.role)}</td></tr>
      <tr><td style="padding:3px 12px 3px 0;color:#666">Téléphone / WhatsApp</td><td><a href="tel:${e(sub.lead.phone)}">${e(sub.lead.phone)}</a></td></tr>
      <tr><td style="padding:3px 12px 3px 0;color:#666">E-mail</td><td><a href="mailto:${e(sub.lead.email)}">${e(sub.lead.email)}</a></td></tr>
      <tr><td style="padding:3px 12px 3px 0;color:#666">Rendez-vous souhaité</td><td>${RDV_LABEL[sub.lead.rdvMode]}</td></tr>
      <tr><td style="padding:3px 12px 3px 0;color:#666">Secteur · taille</td><td>${e(sector.label)} · ${e(size)}</td></tr>
    </table>
    <h3 style="margin:16px 0 6px">Scores par axe</h3>
    <table style="border-collapse:collapse;width:100%">${axesRows}</table>
    <h3 style="margin:16px 0 6px">Feuille de route proposée</h3>
    <ol style="margin:0;padding-left:20px">${roadmap || "<li>Aucune action : tous les critères sont au niveau 5.</li>"}</ol>
    <h3 style="margin:16px 0 6px">Réponses détaillées</h3>
    <table style="border-collapse:collapse;width:100%;font-size:13px">${answersRows}</table>
    <p style="color:#999;font-size:12px;margin-top:16px">Offre la plus pertinente : ${e(OFFERS[result.offers[0].offer].name)}. Pondération ${e(sector.label)} : ${AXES.map((a) => `${a.short} ${Math.round(sector.weights[a.id] * 100)} %`).join(", ")}.</p>
  </div>`;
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
  // Le score est toujours recalculé ici : on ne fait pas confiance à celui du navigateur.
  const result = computeRadar(submission.answers, submission.sectorId);

  // Envoi à l'équipe. Un échec d'envoi ne prive pas le visiteur de ses résultats :
  // il est journalisé et signalé dans la réponse.
  let delivered = false;
  if (contactConfig.smtp.auth.user && contactConfig.smtp.auth.pass) {
    try {
      const transporter = nodemailer.createTransport(contactConfig.smtp);
      await transporter.sendMail({
        from: `"Radar Digital Blackwire" <${contactConfig.smtp.auth.user}>`,
        replyTo: submission.lead.email,
        to: contactConfig.receiverEmail,
        subject: `[Radar Digital] ${submission.lead.name} — ${Math.round(result.globalScore)}/100 — à rappeler`,
        html: leadEmailHtml(submission, result),
      });
      delivered = true;
    } catch (error) {
      console.error("[radar] Échec de l'envoi de l'e-mail :", error);
    }
  } else {
    console.warn("[radar] SMTP non configuré : lead non transmis par e-mail.");
  }

  return NextResponse.json({ ok: true, result, delivered }, { status: 200 });
}
