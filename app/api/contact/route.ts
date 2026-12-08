import { NextResponse } from "next/server";
import { processLead } from "@/lib/leads";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

  const subject = (subjectType.startsWith("Autre") && customSubject ? customSubject : subjectType)
    .replace(/[\r\n]+/g, " ")
    .slice(0, 150);

  // Pas de case à cocher ici : la base légale est la demande elle-même (politique de confidentialité).
  const outcome = await processLead({ source: "contact", name, email, subject, message, consent: false });

  if (!outcome.received) {
    return NextResponse.json({ error: "Une erreur est survenue lors de l'envoi." }, { status: 500 });
  }
  return NextResponse.json({ success: true }, { status: 200 });
}
