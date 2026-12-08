export const contactConfig = {
  // L'adresse email qui recevra les soumissions du formulaire
  receiverEmail: process.env.CONTACT_RECEIVER_EMAIL || 'contact@blackwire.com',
  
  // Le préfixe ajouté au sujet de l'email pour le repérer facilement
  subjectPrefix: '[Blackwire Website] Nouvelle Demande:',
  
  // Configuration SMTP pour envoyer l'email
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: process.env.SMTP_SECURE === 'true' || true, // true pour le port 465, false pour les autres (ex: 587)
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },
};