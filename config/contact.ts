import { company } from "./company.ts";

const port = parseInt(process.env.SMTP_PORT || "587", 10);

export const contactConfig = {
  // Adresse qui reçoit les leads du radar et les messages du formulaire de contact.
  receiverEmail: process.env.CONTACT_RECEIVER_EMAIL || company.email,

  // Préfixe ajouté au sujet des e-mails du formulaire de contact.
  subjectPrefix: "[Blackwire Website] Nouvelle Demande:",

  // SMTP — par défaut Microsoft 365 (smtp.office365.com, port 587, STARTTLS).
  // Avec Microsoft 365, l'expéditeur doit être la boîte authentifiée (SMTP_USER),
  // et « SMTP AUTH » doit être activé pour cette boîte dans le centre d'administration.
  smtp: {
    host: process.env.SMTP_HOST || "smtp.office365.com",
    port,
    // true uniquement pour le TLS implicite (port 465) ; 587 utilise STARTTLS.
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    requireTLS: port !== 465,
    auth: {
      user: process.env.SMTP_USER || "",
      pass: process.env.SMTP_PASS || "",
    },
  },
};
