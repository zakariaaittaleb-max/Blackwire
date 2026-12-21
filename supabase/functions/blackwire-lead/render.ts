/**
 * Logique pure de l'Edge Function blackwire-lead (aucune dépendance) :
 * validation de la charge utile, rendu de l'e-mail et préparation de la piste Odoo.
 * Partagée avec le site (types) et testée par `npm test`.
 *
 * La fonction est publique (comme /api/radar) : tout texte reçu est échappé et le
 * destinataire de l'e-mail est fixé côté serveur.
 */

export interface RadarSummary {
  sectorId: string;
  sizeId: string;
  sectorLabel: string;
  /** Précision saisie pour le secteur « Autre » (vide sinon). */
  sectorOther: string;
  sizeLabel: string;
  scope: { type: "entreprise" | "departement"; name: string; label: string };
  frameworkVersion: string;
  globalScore: number;
  globalLevel: number;
  globalLevelName: string;
  axes: { id: string; name: string; score: number; levelName: string }[];
  roadmap: { questionId: string; title: string; horizon: string; offerName: string }[];
  answers: { id: string; criterion: string; level: number }[];
  topOffer: OfferKey;
  topOfferName: string;
  weightsText: string;
}

export interface LeadPayload {
  source: "radar" | "contact";
  name: string;
  email: string;
  phone?: string;
  role?: string;
  rdvMode?: "visio" | "presentiel" | "indifferent";
  subject?: string;
  message?: string;
  consent: boolean;
  radar?: RadarSummary;
}

export interface OdooLeadInput {
  title: string;
  contactName: string;
  email: string;
  phone?: string;
  role?: string;
  description: string;
  team: string;
  source: string;
  tags: string[];
  priority: "0" | "1" | "2" | "3";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, min: number, max: number) => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : 0;
  return Math.min(max, Math.max(min, n));
};
const arr = (v: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(v) ? v.slice(0, max).filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null) : [];

/** Nettoie une charge utile non fiable ; renvoie null si elle est inexploitable. */
export function parsePayload(input: unknown): LeadPayload | null {
  if (typeof input !== "object" || input === null) return null;
  const r = input as Record<string, unknown>;
  const source = r.source === "radar" || r.source === "contact" ? r.source : null;
  const name = str(r.name, 80);
  const email = str(r.email, 120).toLowerCase();
  if (!source || name.length < 2 || !EMAIL_RE.test(email)) return null;

  const phone = str(r.phone, 20).replace(/[\s().-]/g, "");
  const rdvMode = r.rdvMode === "visio" || r.rdvMode === "presentiel" || r.rdvMode === "indifferent" ? r.rdvMode : undefined;
  const p: LeadPayload = {
    source,
    name,
    email,
    phone: /^\+?\d{8,15}$/.test(phone) ? phone : undefined,
    role: str(r.role, 80) || undefined,
    rdvMode,
    subject: str(r.subject, 150).replace(/[\r\n]+/g, " ") || undefined,
    message: str(r.message, 5000) || undefined,
    consent: r.consent === true,
  };
  if (source === "contact" && (!p.subject || !p.message)) return null;

  if (source === "radar") {
    const x = (typeof r.radar === "object" && r.radar !== null ? r.radar : null) as Record<string, unknown> | null;
    if (!x || !p.phone) return null;
    const sc = (typeof x.scope === "object" && x.scope !== null ? x.scope : {}) as Record<string, unknown>;
    const scopeType = sc.type === "departement" ? "departement" : "entreprise";
    const topOffer: OfferKey = typeof x.topOffer === "string" && Object.hasOwn(OFFER_TAG, x.topOffer) ? (x.topOffer as OfferKey) : "audit";
    p.radar = {
      sectorId: str(x.sectorId, 40),
      sizeId: str(x.sizeId, 40),
      sectorLabel: str(x.sectorLabel, 80),
      sectorOther: str(x.sectorOther, 60),
      sizeLabel: str(x.sizeLabel, 80),
      scope: {
        type: scopeType,
        name: scopeType === "departement" ? str(sc.name, 60) : "",
        label: str(sc.label, 120) || "Toute l'entreprise",
      },
      frameworkVersion: str(x.frameworkVersion, 20),
      globalScore: num(x.globalScore, 0, 100),
      globalLevel: Math.round(num(x.globalLevel, 1, 5)),
      globalLevelName: str(x.globalLevelName, 40),
      axes: arr(x.axes, 8).map((a) => ({ id: str(a.id, 40), name: str(a.name, 80), score: num(a.score, 0, 100), levelName: str(a.levelName, 40) })),
      roadmap: arr(x.roadmap, 10).map((a) => ({
        questionId: str(a.questionId, 10),
        title: str(a.title, 200),
        horizon: str(a.horizon, 40),
        offerName: str(a.offerName, 80),
      })),
      answers: arr(x.answers, 40).map((a) => ({ id: str(a.id, 10), criterion: str(a.criterion, 200), level: Math.round(num(a.level, 1, 5)) })),
      topOffer,
      topOfferName: str(x.topOfferName, 80),
      weightsText: str(x.weightsText, 200),
    };
  }
  return p;
}

const e = (s: string | number | undefined) =>
  String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const RDV_LABEL = { visio: "Visio", presentiel: "Présentiel", indifferent: "Indifférent" } as const;

function radarHtml(p: LeadPayload, r: RadarSummary): string {
  const row = (label: string, value: string) => `<tr><td style="padding:3px 12px 3px 0;color:#666">${label}</td><td>${value}</td></tr>`;
  const axes = r.axes
    .map(
      (a) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">${e(a.name)}</td>` +
        `<td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right"><strong>${Math.round(a.score)}</strong>/100 · ${e(a.levelName)}</td></tr>`,
    )
    .join("");
  const roadmap = r.roadmap.map((x) => `<li>${e(x.title)} <span style="color:#8A6D00">(${e(x.horizon)} · ${e(x.offerName)})</span></li>`).join("");
  const answers = r.answers
    .map((a) => `<tr><td style="padding:4px 10px;color:#666">${e(a.id)}</td><td style="padding:4px 10px">${e(a.criterion)}</td><td style="padding:4px 10px;text-align:right">${a.level}/5</td></tr>`)
    .join("");
  return `
  <div style="font-family:Arial,sans-serif;color:#16171A;max-width:640px">
    <h2 style="margin:0 0 4px">Nouveau Radar Digital : à rappeler sous 48 h</h2>
    <p style="margin:0 0 16px;color:#666">Score global <strong style="color:#16171A">${Math.round(r.globalScore)}/100</strong> · niveau ${r.globalLevel} (${e(r.globalLevelName)})</p>
    <table style="border-collapse:collapse;margin-bottom:16px">
      ${row("Nom", `<strong>${e(p.name)}</strong>`)}
      ${row("Fonction", e(p.role))}
      ${row("Téléphone / WhatsApp", `<a href="tel:${e(p.phone)}">${e(p.phone)}</a>`)}
      ${row("E-mail", `<a href="mailto:${e(p.email)}">${e(p.email)}</a>`)}
      ${row("Rendez-vous souhaité", p.rdvMode ? RDV_LABEL[p.rdvMode] : "")}
      ${row("Secteur · taille", `${e(r.sectorLabel)} · ${e(r.sizeLabel)}`)}
      ${row("Périmètre", e(r.scope.label))}
      ${p.message ? row("Informations particulières", `<span style="white-space:pre-wrap">${e(p.message)}</span>`) : ""}
    </table>
    <h3 style="margin:16px 0 6px">Scores par axe</h3>
    <table style="border-collapse:collapse;width:100%">${axes}</table>
    <h3 style="margin:16px 0 6px">Feuille de route proposée</h3>
    <ol style="margin:0;padding-left:20px">${roadmap || "<li>Aucune action : tous les critères sont au niveau 5.</li>"}</ol>
    <h3 style="margin:16px 0 6px">Réponses détaillées</h3>
    <table style="border-collapse:collapse;width:100%;font-size:13px">${answers}</table>
    <p style="color:#999;font-size:12px;margin-top:16px">Offre la plus pertinente : ${e(r.topOfferName)}. Pondération ${e(r.sectorLabel)} : ${e(r.weightsText)}.</p>
  </div>`;
}

function contactHtml(p: LeadPayload): string {
  return `
  <div style="font-family:Arial,sans-serif;padding:20px;color:#333">
    <h2 style="color:#8A6D00">Nouvelle demande de contact (site web)</h2>
    <p><strong>Nom :</strong> ${e(p.name)}</p>
    <p><strong>E-mail :</strong> ${e(p.email)}</p>
    <p><strong>Sujet :</strong> ${e(p.subject)}</p>
    <hr style="border:none;border-top:1px solid #eee;margin:20px 0" />
    <h3>Message :</h3>
    <p style="white-space:pre-wrap;background-color:#f9f9f9;padding:15px;border-radius:5px;font-size:14px;line-height:1.5">${e(p.message)}</p>
  </div>`;
}

export function renderEmail(p: LeadPayload): { fromName: string; subject: string; html: string } {
  if (p.source === "radar" && p.radar) {
    return {
      fromName: "Radar Digital Blackwire",
      subject: `[Radar Digital] ${p.name} | ${p.radar.scope.type === "departement" ? `${p.radar.scope.name} | ` : ""}${Math.round(p.radar.globalScore)}/100 | à rappeler`,
      html: radarHtml(p, p.radar),
    };
  }
  return { fromName: "Formulaire Contact Blackwire", subject: `[Blackwire Website] Nouvelle demande : ${p.subject}`, html: contactHtml(p) };
}

/** Étiquette Odoo du métier correspondant à l'offre la plus pertinente. */
const OFFER_TAG = {
  audit: "Segment : ERP / digitalisation",
  infrastructure: "Métier : ERP",
  automatisation: "Métier : IA / automatisation",
  formation: "Métier : Formation",
} as const;
export type OfferKey = keyof typeof OFFER_TAG;

/** Équipe et étiquette métier Odoo selon le sujet du formulaire de contact. */
function contactRouting(subject: string): { team: string; tags: string[] } {
  const s = subject.toLowerCase();
  if (s.includes("erp") || s.includes("infrastructure")) return { team: "Intégration IT/OT", tags: ["Métier : ERP"] };
  if (s.includes("automatisation") || s.includes(" ia")) return { team: "Formation & Conseil", tags: ["Métier : IA / automatisation"] };
  if (s.includes("formation") || s.includes("giac") || s.includes("csf")) return { team: "Formation & Conseil", tags: ["Métier : Formation"] };
  if (s.includes("audit")) return { team: "Formation & Conseil", tags: ["Segment : ERP / digitalisation"] };
  return { team: "Formation & Conseil", tags: [] };
}

export function toOdooLead(p: LeadPayload, html: string): OdooLeadInput {
  const base = { contactName: p.name, email: p.email, phone: p.phone, role: p.role, description: html };
  if (p.source === "radar" && p.radar) {
    const score = Math.round(p.radar.globalScore);
    const infra = p.radar.topOffer === "infrastructure";
    // Câblage au niveau 1 ou 2 : on signale le besoin au métier courants faibles.
    const cabling = (p.radar.answers.find((a) => a.id === "INF2")?.level ?? 5) <= 2;
    return {
      ...base,
      title: `Radar Digital | ${p.name} | ${score}/100`,
      team: infra ? "Intégration IT/OT" : "Formation & Conseil",
      source: "Radar Digital Blackwire",
      tags: [
        "Source : Radar Digital",
        OFFER_TAG[p.radar.topOffer],
        ...(cabling ? ["Métier : Câblage / courants faibles"] : []),
        ...(p.role === "Dirigeant / Gérant" ? ["Persona : DG"] : []),
      ],
      // Plus la maturité est basse, plus le besoin d'accompagnement est fort.
      priority: score < 40 ? "2" : "1",
    };
  }
  const { team, tags } = contactRouting(p.subject ?? "");
  return {
    ...base,
    title: `Site web | ${p.subject} | ${p.name}`,
    team,
    source: "Site web - Formulaire de contact",
    tags: ["Source : Inbound", ...tags],
    priority: "1",
  };
}

/** Ligne pour public.blackwire_record_lead. */
export function toLeadRow(p: LeadPayload) {
  const r = p.radar;
  return {
    source: p.source,
    name: p.name,
    email: p.email,
    phone: p.phone ?? null,
    role: p.role ?? null,
    rdv_mode: p.rdvMode ?? null,
    subject: p.subject ?? null,
    message: p.message ?? null,
    scope_type: r?.scope.type ?? null,
    scope_name: r?.scope.type === "departement" ? r.scope.name : null,
    consent: p.consent,
    sector_id: r?.sectorId ?? null,
    sector_other: r?.sectorOther || null,
    size_id: r?.sizeId ?? null,
    answers: r ? Object.fromEntries(r.answers.map((a) => [a.id, a.level])) : null,
    global_score: r ? Math.round(r.globalScore * 10) / 10 : null,
    global_level: r?.globalLevel ?? null,
    axis_scores: r ? Object.fromEntries(r.axes.map((a) => [a.id, Math.round(a.score * 10) / 10])) : null,
    roadmap: r ? r.roadmap.map((x) => x.questionId) : null,
    framework_version: r?.frameworkVersion ?? null,
  };
}

/* ───────────────────────── Alertes (push téléphone et e-mail d'alerte) ───────────────────────── */

export interface NotificationSettings {
  push_enabled: boolean;
  push_topic: string;
  email_enabled: boolean;
  email_to: string;
}

const TOPIC_RE = /^[A-Za-z0-9_-]{8,64}$/;

/** Réglages d'alerte nettoyés ; une alerte sans destination valide est considérée comme éteinte. */
export function parseNotificationSettings(input: unknown): NotificationSettings {
  const r = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const topic = str(r.push_topic, 64);
  const to = str(r.email_to, 120).toLowerCase();
  return {
    push_enabled: r.push_enabled === true && TOPIC_RE.test(topic),
    push_topic: TOPIC_RE.test(topic) ? topic : "",
    email_enabled: r.email_enabled === true && EMAIL_RE.test(to),
    email_to: EMAIL_RE.test(to) ? to : "",
  };
}

export interface LeadAlert {
  title: string;
  body: string;
}

/**
 * Texte court de l'alerte. Volontairement sans téléphone, e-mail ni message du prospect :
 * le push transite par un service tiers, le détail reste dans l'e-mail complet et dans /admin.
 */
export function renderAlert(p: LeadPayload): LeadAlert {
  if (p.source === "radar" && p.radar) {
    const r = p.radar;
    const where = [r.sectorLabel, r.sizeLabel].filter(Boolean).join(" · ");
    return {
      title: `Nouveau lead Radar : ${p.name}`,
      body: `Score ${Math.round(r.globalScore)}/100 (niveau ${r.globalLevel})${where ? ` · ${where}` : ""}. À rappeler sous 48 h.`,
    };
  }
  return { title: `Nouveau contact : ${p.name}`, body: p.subject ?? "Demande via le formulaire de contact." };
}

/** En-têtes HTTP n'acceptent que du Latin-1 : le texte accentué est envoyé encodé (RFC 2047). */
export const mimeHeader = (s: string) => `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(s)))}?=`;

export function renderAlertEmail(a: LeadAlert, adminUrl: string): { subject: string; html: string } {
  return {
    subject: `[Alerte lead] ${a.title}`,
    html: `<div style="font-family:Arial,sans-serif;color:#16171A;max-width:520px">
  <h2 style="margin:0 0 8px">${e(a.title)}</h2>
  <p style="margin:0 0 16px">${e(a.body)}</p>
  <p style="margin:0"><a href="${e(adminUrl)}" style="color:#8A6D00">Ouvrir l'espace admin</a></p>
  <p style="color:#999;font-size:12px;margin-top:16px">Le détail complet est dans l'e-mail envoyé à l'équipe. Cette alerte se règle dans l'admin, onglet Alertes.</p>
</div>`,
  };
}
