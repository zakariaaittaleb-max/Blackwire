/**
 * Données structurées schema.org (JSON-LD) : elles décrivent Blackwire sans ambiguïté aux
 * moteurs de recherche ET aux moteurs génératifs (Google AI Overviews, ChatGPT Search,
 * Perplexity, Copilot, Claude), qui s'en servent pour citer une entité fiable.
 * Source unique : config/company.ts. Ne rien affirmer ici qui ne figure pas sur le site.
 */
import { company, team } from "@/config/company";
import { AXES } from "@/lib/radar/framework";

const ORG_ID = `${company.url}/#organization`;
const SITE_ID = `${company.url}/#website`;

export const SERVICES = [
  "Audit digital",
  "Infrastructure & ERP",
  "Automatisation & intégration IA",
  "Formation à l'intelligence hybride",
];

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORG_ID,
    name: company.name,
    slogan: company.slogan,
    legalName: company.legal.legalName,
    url: company.url,
    logo: `${company.url}/icon.svg`,
    image: `${company.url}/opengraph-image`,
    email: company.email,
    telephone: company.phone.e164,
    description:
      "Cabinet de conseil en transformation digitale au Maroc : Radar Digital (diagnostic gratuit de maturité digitale et IA), audit digital, infrastructure et ERP, automatisation et intégration de l'IA, formation à l'intelligence hybride.",
    address: {
      "@type": "PostalAddress",
      ...(company.legal.address ? { streetAddress: company.legal.address } : {}),
      addressLocality: "Casablanca",
      addressCountry: "MA",
    },
    areaServed: [{ "@type": "Country", name: "Maroc" }, ...company.presence.cities.map((name) => ({ "@type": "City", name }))],
    knowsAbout: [
      "Transformation digitale",
      "Maturité digitale",
      "Intelligence artificielle en entreprise",
      "Automatisation des processus",
      "ERP",
      "Gouvernance des données",
      "Cybersécurité",
      "Formation GIAC et CSF",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: company.email,
      telephone: company.phone.e164,
      areaServed: "MA",
      availableLanguage: ["French", "Arabic"],
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Accompagnement Blackwire",
      itemListElement: SERVICES.map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
    },
    ...(company.social.length ? { sameAs: company.social.map((s) => s.href) } : {}),
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE_ID,
    url: company.url,
    name: company.name,
    inLanguage: "fr-MA",
    publisher: { "@id": ORG_ID },
  };
}

export function radarServiceSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${company.url}/radar#service`,
    name: "Radar Digital Blackwire",
    serviceType: "Diagnostic de maturité digitale et IA",
    url: `${company.url}/radar`,
    provider: { "@id": ORG_ID },
    areaServed: { "@type": "Country", name: "Maroc" },
    description:
      "Auto-évaluation en 5 minutes sur 5 axes, notée sur l'échelle de maturité CMMI à 5 niveaux et pondérée selon le secteur, avec radar, score, feuille de route, rapport PDF et rappel d'un consultant sous 48 heures.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "MAD", availability: "https://schema.org/OnlineOnly" },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Les 5 axes du Radar Digital",
      itemListElement: AXES.map((a) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: a.name, description: a.description } })),
    },
  };
}

export function faqSchema(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${company.url}${it.path}` })),
  };
}

export function articleSchema(g: { slug: string; title: string; description: string; published: string; updated: string }) {
  const url = `${company.url}/guides/${g.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: g.title,
    description: g.description,
    url,
    mainEntityOfPage: url,
    datePublished: g.published,
    dateModified: g.updated,
    inLanguage: "fr-MA",
    image: `${company.url}/opengraph-image`,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
  };
}

export function teamSchema() {
  return team.map((m) => ({
    "@context": "https://schema.org",
    "@type": "Person",
    name: m.name,
    jobTitle: m.role,
    url: m.website,
    worksFor: { "@id": ORG_ID },
    sameAs: [m.linkedin, m.website],
  }));
}
