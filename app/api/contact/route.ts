import { NextResponse } from "next/server";
import { contactConfig } from "@/config/contact";
import { processLead } from "@/lib/leads";

const escapeHtml = (s: string) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Équipe et étiquette métier Odoo selon le sujet choisi dans le formulaire. */
function routing(subject: string): { team: string; tags: string[] } {
  const s = subject.toLowerCase();
  if (s.includes("erp") || s.includes("infrastructure")) return { team: "Intégration IT/OT", tags: ["Métier : ERP"] };
  if (s.includes("automatisation") || s.includes(" ia")) return { team: "Formation & Conseil", tags: ["Métier : IA / automatisation"] };
  if (s.includes("formation") || s.includes("giac") || s.includes("csf")) return { team: "Formation & Conseil", tags: ["Métier : Formation"] };
  if (s.includes("audit")) return { team: "Formation & Conseil", tags: ["Segment : ERP / digitalisation"] };
  return { team: "Formation & Conseil", tags: [] };
}

export async function POST(request: Request) {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const name = String(data.name ?? "").trim();
  const email = String(data.email ?? "").trim().toLowerCase();
  const subjectType = String(data.subjectType ?? "").trim();
  const customSubject = String(data.customSubject ?? "").trim();
  const message = String(data.message ?? "").trim();

  if (!name || !email || !subjectType || !message) {
    return NextResponse.json({ error: "Tous les champs obligatoires doivent être remplis." }, { status: 400 });
  }
  if (name.length < 2 || name.length > 80 || !EMAIL_RE.test(email) || email.length > 120 || message.length > 5000) {
    return NextResponse.json({ error: "Certains champs sont invalides." }, { status: 400 });
  }

  const finalSubject = (subjectType.startsWith("Autre") && customSubject ? customSubject : subjectType)
    .replace(/[\r\n]+/g, " ")
    .slice(0, 150);
  const e = { name: escapeHtml(name), email: escapeHtml(email), subject: escapeHtml(finalSubject), message: escapeHtml(message) };
  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
      <h2 style="color: #8A6D00;">Nouvelle demande de contact (site web)</h2>
      <p><strong>Nom :</strong> ${e.name}</p>
      <p><strong>E-mail :</strong> ${e.email}</p>
      <p><strong>Sujet :</strong> ${e.subject}</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
      <h3>Message :</h3>
      <p style="white-space: pre-wrap; background-color: #f9f9f9; padding: 15px; border-radius: 5px; font-size: 14px; line-height: 1.5;">${e.message}</p>
    </div>`;
  const { team, tags } = routing(finalSubject);

  const outcome = await processLead(
    "contact",
    // Pas de case à cocher ici : la base légale est la demande elle-même (politique de confidentialité).
    { source: "contact", name, email, subject: finalSubject, message, consent: false },
    { fromName: "Formulaire Contact Blackwire", replyTo: email, subject: `${contactConfig.subjectPrefix} ${finalSubject}`, html },
    {
      title: `Site web — ${finalSubject} — ${name}`,
      contactName: name,
      email,
      description: html,
      team,
      source: "Site web - Formulaire de contact",
      tags: ["Source : Inbound", ...tags],
    },
  );

  if (!outcome.received) {
    return NextResponse.json({ error: "Une erreur est survenue lors de l'envoi." }, { status: 500 });
  }
  return NextResponse.json({ success: true }, { status: 200 });
}
