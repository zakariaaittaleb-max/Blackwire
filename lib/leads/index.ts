/**
 * Traitement d'un lead : 1) Supabase (registre de référence), puis en parallèle
 * 2) e-mail à l'équipe et 3) piste dans le CRM Odoo. Chaque canal est indépendant :
 * l'échec de l'un n'empêche pas les autres, et le résultat est noté sur le lead.
 * À n'importer que depuis les routes API.
 */
import nodemailer from "nodemailer";
import { contactConfig } from "../../config/contact.ts";
import { createOdooLead, odooConfigured, type OdooLeadInput } from "./odoo.ts";
import { insertLead, supabaseConfigured, updateLeadSync, type LeadRow } from "./supabase.ts";

export interface LeadEmail {
  fromName: string;
  replyTo: string;
  subject: string;
  html: string;
}

export interface LeadOutcome {
  stored: boolean;
  delivered: boolean;
  crm: boolean;
  /** Au moins un canal a reçu le lead. */
  received: boolean;
}

const smtpConfigured = () => Boolean(contactConfig.smtp.auth.user && contactConfig.smtp.auth.pass);

async function sendEmail(mail: LeadEmail) {
  const transporter = nodemailer.createTransport(contactConfig.smtp);
  await transporter.sendMail({
    from: `"${mail.fromName}" <${contactConfig.smtp.auth.user}>`,
    replyTo: mail.replyTo,
    to: contactConfig.receiverEmail,
    subject: mail.subject,
    html: mail.html,
  });
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function processLead(tag: string, row: LeadRow, mail: LeadEmail, crm: OdooLeadInput): Promise<LeadOutcome> {
  let leadId: string | null = null;
  if (supabaseConfigured()) {
    try {
      leadId = await insertLead(row);
    } catch (e) {
      console.error(`[${tag}] Supabase :`, errorText(e));
    }
  } else {
    console.warn(`[${tag}] Supabase non configuré : lead non enregistré en base.`);
  }

  const [mailResult, crmResult] = await Promise.allSettled([
    smtpConfigured() ? sendEmail(mail) : Promise.reject(new Error("SMTP non configuré")),
    odooConfigured() ? createOdooLead(crm) : Promise.reject(new Error("Odoo non configuré")),
  ]);
  if (mailResult.status === "rejected") console.error(`[${tag}] E-mail :`, errorText(mailResult.reason));
  if (crmResult.status === "rejected") console.error(`[${tag}] Odoo :`, errorText(crmResult.reason));

  const delivered = mailResult.status === "fulfilled";
  const odooLeadId = crmResult.status === "fulfilled" ? crmResult.value : null;

  if (leadId) {
    try {
      await updateLeadSync(leadId, {
        emailDelivered: delivered,
        odooLeadId,
        odooError: crmResult.status === "rejected" ? errorText(crmResult.reason) : null,
      });
    } catch (e) {
      console.error(`[${tag}] Supabase (suivi) :`, errorText(e));
    }
  }

  const outcome = { stored: leadId !== null, delivered, crm: odooLeadId !== null };
  return { ...outcome, received: outcome.stored || outcome.delivered || outcome.crm };
}
