import { company } from "@/config/company";
import { AXES, MATURITY_LEVELS } from "@/lib/radar/framework";
import { FAQ } from "@/lib/content/faq";
import { SERVICES } from "@/lib/seo/schema";
import { GUIDES } from "@/lib/content/guides";

/**
 * /llms.txt : résumé en Markdown destiné aux assistants IA (proposition llmstxt.org).
 * Généré à partir des mêmes sources que le site, pour ne jamais diverger de ce qui y est écrit.
 */
export const dynamic = "force-static";

export function GET() {
  const body = `# ${company.name}

> ${company.name} est un cabinet de conseil en transformation digitale basé à Casablanca, qui intervient ${company.presence.summary} (${company.presence.cities.join(", ")}), en visio ou en présentiel. Son point d'entrée est le Radar Digital : un diagnostic gratuit de 5 minutes qui mesure la maturité digitale et IA d'une organisation, suivi du rappel d'un consultant sous 48 heures.

## Radar Digital (gratuit, sans engagement)

- 20 questions, chacune décrivant 5 situations concrètes ; environ 5 minutes.
- Résultat : un radar sur 5 axes, un score sur 100, un niveau de maturité, des points forts et une feuille de route priorisée, téléchargeable en PDF.
- Les 5 axes :
${AXES.map((a) => `  - ${a.name} : ${a.description}`).join("\n")}
- Échelle de maturité (CMMI, 5 niveaux) : ${MATURITY_LEVELS.map((l) => `${l.level}. ${l.name}`).join(", ")}.
- Référentiels : EU Digital Maturity Assessment (Commission européenne), DAMA-DMBOK 2, DigComp 2.2, Digital Intensity Index (Eurostat), ISO/IEC 11801-1, ISO/IEC 27001:2022, DNSSI (DGSSI).
- Les axes sont pondérés selon le secteur d'activité.

## Accompagnement

${SERVICES.map((s) => `- ${s}`).join("\n")}
- Les formations peuvent être financées par les dispositifs marocains GIAC et CSF (Contrats Spéciaux de Formation).

## Pages

- [Accueil](${company.url}/) : présentation du Radar Digital, de la méthode et de l'accompagnement.
- [Radar Digital](${company.url}/radar) : le questionnaire en ligne.
- [Guides](${company.url}/guides) : réponses détaillées aux questions des dirigeants.
${GUIDES.map((g) => `  - [${g.title}](${company.url}/guides/${g.slug}) : ${g.answer}`).join("\n")}
- [À propos](${company.url}/a-propos) : le cabinet et son équipe.
- [Contact](${company.url}/contact) : formulaire, e-mail, téléphone et WhatsApp.
- [Politique de confidentialité](${company.url}/politique-confidentialite) : données collectées, loi 09-08.

## Questions fréquentes

${FAQ.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

## Contact

- E-mail : ${company.email}
- Téléphone et WhatsApp : ${company.phone.display}
- Site : ${company.url}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
