import { company } from "./company.ts";

const port = parseInt(process.env.SMTP_PORT || "465", 10);

export const contactConfig = {
  // Adresse qui reçoit les leads du radar et les messages du formulaire de contact.
  receiverEmail: process.env.CONTACT_RECEIVER_EMAIL || company.email,

  // Préfixe ajouté au sujet des e-mails du formulaire de contact.
  subjectPrefix: "[Blackwire Website] Nouvelle Demande:",

  // SMTP — par défaut la messagerie Hostinger (smtp.hostinger.com, port 465, TLS).
  // L'expéditeur est la boîte authentifiée (SMTP_USER, par défaut support@blackwire.ma).
  // Le mot de passe (SMTP_PASS) n'est jamais dans le code : il se saisit dans Vercel.
  smtp: {
    host: process.env.SMTP_HOST || "smtp.hostinger.com",
    port,
    // true uniquement pour le TLS implicite (port 465) ; 587 utilise STARTTLS.
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    requireTLS: port !== 465,
    auth: {
      user: process.env.SMTP_USER || "support@blackwire.ma",
      pass: process.env.SMTP_PASS || "",
    },
  },
};
