/**
 * Coordonnées et informations légales de Blackwire : source unique, utilisée par le pied
 * de page, la page contact, le rapport PDF, les e-mails et les pages légales.
 *
 * Les champs à `null` ne sont pas encore connus : les pages légales les omettent
 * tant qu'ils ne sont pas renseignés.
 */
export const company = {
  name: "Blackwire",
  /** Signature de marque : pied de page et données structurées (schema.org). */
  slogan: "Systèmes fiables. IA puissante. Équipes expertes.",
  domain: "blackwire.ma",
  url: "https://blackwire.ma",
  email: "team@blackwire.ma",
  phone: {
    /** Format international, pour les liens tel: et WhatsApp. */
    e164: "+212788034562",
    display: "+212 7 88 03 45 62",
  },
  whatsapp: {
    number: "212788034562",
    message: "Bonjour Blackwire, je souhaite échanger au sujet de mon Radar Digital.",
  },
  /** Rendez-vous : en visio, ou en présentiel partout au Maroc. */
  presence: {
    summary: "partout au Maroc",
    cities: ["Casablanca", "Rabat", "Marrakech", "Tanger"],
  },
  legal: {
    legalName: "Blackwire SARL",
    form: "SARL",
    capital: null as string | null,
    address: null as string | null,
    city: "Casablanca, Maroc",
    rc: null as string | null,
    ice: null as string | null,
    identifiantFiscal: null as string | null,
    publicationDirector: null as string | null,
    /** Numéro de récépissé de déclaration CNDP (loi 09-08), une fois obtenu. */
    cndpNumber: null as string | null,
  },
  /** Durée de conservation des données d'un prospect sans suite commerciale. */
  leadRetention: "3 ans à compter du dernier contact",
  social: [{ label: "LinkedIn", href: "https://www.linkedin.com/company/136114776/" }] as { label: string; href: string }[],
};

/** Équipe affichée sur /a-propos et reprise en JSON-LD (Person). N'ajouter que des faits confirmés. */
export const team = [
  {
    name: "Zakaria Ait Taleb",
    role: "Consultant",
    linkedin: "https://www.linkedin.com/in/zakaria-a-34145b6a/",
    website: "https://praittaleb.com/",
  },
];

export const whatsappUrl = (message: string = company.whatsapp.message) =>
  `https://wa.me/${company.whatsapp.number}?text=${encodeURIComponent(message)}`;
