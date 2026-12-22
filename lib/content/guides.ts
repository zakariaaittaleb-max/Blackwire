import { AXES, MATURITY_LEVELS, REFERENCES } from "@/lib/radar/framework";

/**
 * Guides : pages qui répondent à une question précise, réponse en première phrase.
 * Ils alimentent /guides, le sitemap, /llms.txt et les données structurées (Article + FAQPage).
 * Règle : ne rien affirmer ici qui ne soit vérifiable ; les chiffres réglementaires (taux,
 * plafonds) sont volontairement absents tant qu'ils n'ont pas été confirmés par la source officielle.
 */
export type GuideSection = {
  heading: string;
  paragraphs?: string[];
  items?: { title?: string; text: string }[];
  ordered?: boolean;
};

export type Guide = {
  slug: string;
  /** Titre de la page (H1) : la question telle que la tape un dirigeant. */
  title: string;
  /** Titre de l'onglet et des résultats de recherche : 30 à 65 caractères. */
  metaTitle: string;
  /** Meta description : 70 à 160 caractères. */
  description: string;
  published: string;
  updated: string;
  /** Réponse courte, affichée en tête de page et reprise telle quelle par les moteurs génératifs. */
  answer: string;
  sections: GuideSection[];
  faq: { q: string; a: string }[];
};

export const GUIDES: Guide[] = [
  {
    slug: "mesurer-maturite-digitale-entreprise",
    title: "Comment mesurer la maturité digitale d'une entreprise ?",
    metaTitle: "Mesurer la maturité digitale d'une entreprise : guide",
    description:
      "Les 5 dimensions à évaluer, l'échelle à 5 niveaux, les référentiels reconnus et la méthode pas à pas pour mesurer la maturité digitale et IA d'une entreprise.",
    published: "2026-12-19",
    updated: "2026-12-19",
    answer:
      "On mesure la maturité digitale en notant l'entreprise sur plusieurs dimensions (stratégie, infrastructure, données, automatisation et IA, compétences), chacune sur une échelle à niveaux comme les 5 niveaux du CMMI, puis en pondérant le résultat selon le secteur. Le score obtenu sert de point de départ à une feuille de route priorisée, confirmée ensuite par un audit sur le terrain.",
    sections: [
      {
        heading: "Les 5 dimensions à évaluer",
        paragraphs: ["Une mesure utile couvre l'ensemble de l'organisation, pas seulement les outils. Le Radar Digital de Blackwire retient cinq axes, chacun noté sur 4 critères :"],
        items: AXES.map((a) => ({ title: a.name, text: a.description })),
      },
      {
        heading: "Une échelle de maturité à 5 niveaux",
        paragraphs: ["Chaque critère est positionné sur l'échelle du CMMI, décrite par des situations observables plutôt que par un avis personnel, ce qui limite la subjectivité :"],
        items: MATURITY_LEVELS.map((l) => ({ title: `Niveau ${l.level} : ${l.name}`, text: l.summary })),
        ordered: false,
      },
      {
        heading: "Les référentiels sur lesquels s'appuyer",
        paragraphs: ["Un score n'a de valeur que s'il repose sur des référentiels publics et reconnus. Le Radar Digital mobilise :"],
        items: REFERENCES.map((r) => ({ title: r.name, text: `${r.publisher}. ${r.scope}` })),
      },
      {
        heading: "La méthode, pas à pas",
        ordered: true,
        items: [
          { title: "Définir le périmètre", text: "L'organisation entière ou un département : les réponses ne sont pas les mêmes, il faut choisir avant de commencer." },
          { title: "Répondre sur des situations concrètes", text: "Pour chaque critère, choisir la situation qui décrit le mieux l'existant aujourd'hui, pas l'objectif visé." },
          { title: "Pondérer selon le secteur", text: "Un cabinet médical et un industriel n'ont pas les mêmes priorités : les axes sont pondérés selon l'activité." },
          { title: "Transformer le score en feuille de route", text: "Le score ne vaut que s'il débouche sur des actions classées par horizon (0-3, 3-6, 6-12 mois)." },
          { title: "Confirmer sur le terrain", text: "Une auto-évaluation oriente ; l'audit digital vérifie les processus, les outils et les données en conditions réelles." },
        ],
      },
      {
        heading: "Les erreurs fréquentes",
        items: [
          { text: "Confondre maturité et équipement : posséder un ERP ne dit rien de la façon dont il est utilisé." },
          { text: "Répondre en visant l'objectif plutôt que l'existant, ce qui gonfle le score et masque les vrais points faibles." },
          { text: "Faire remplir le questionnaire par une seule personne sans vue d'ensemble de l'organisation." },
          { text: "S'arrêter au score sans le relier à des actions et à un calendrier." },
        ],
      },
    ],
    faq: [
      {
        q: "Combien de temps faut-il pour mesurer sa maturité digitale ?",
        a: "Avec le Radar Digital de Blackwire, environ 5 minutes : 20 questions, chacune décrivant 5 situations concrètes. Le résultat (radar sur 5 axes, score sur 100, niveau de maturité, feuille de route) est disponible immédiatement et téléchargeable en PDF.",
      },
      {
        q: "Existe-t-il un diagnostic de maturité digitale gratuit au Maroc ?",
        a: "Oui : le Radar Digital de Blackwire est gratuit et sans engagement. Il est suivi du rappel d'un consultant sous 48 heures pour lire les résultats avec vous.",
      },
      {
        q: "Quelle différence entre un radar de maturité et un audit digital ?",
        a: "Le radar est une auto-évaluation rapide qui situe l'organisation et fait ressortir les priorités. L'audit digital est l'étape suivante : un consultant analyse sur le terrain les processus, les outils et les données, puis construit une feuille de route chiffrée.",
      },
    ],
  },
  {
    slug: "financer-formation-ia-giac-csf",
    title: "Comment financer une formation IA avec les GIAC et les CSF au Maroc ?",
    metaTitle: "Financer une formation IA avec les GIAC et CSF au Maroc",
    description:
      "Taxe de formation professionnelle, rôle des GIAC et des CSF, étapes d'un dossier de remboursement et points à vérifier avant de former vos équipes à l'IA.",
    published: "2026-12-19",
    updated: "2026-12-19",
    answer:
      "Les entreprises marocaines qui cotisent à la taxe de formation professionnelle peuvent, sous conditions, se faire rembourser une partie du coût de la formation de leurs salariés, notamment par les Contrats Spéciaux de Formation (CSF), avec l'appui des GIAC. Le dossier doit être préparé avant le démarrage de la formation ; le taux de prise en charge dépend de la situation de l'entreprise et des règles en vigueur au moment de la demande.",
    sections: [
      {
        heading: "Le principe",
        paragraphs: [
          "Les entreprises assujetties à la taxe de formation professionnelle alimentent un dispositif qui leur permet de récupérer une partie des dépenses de formation de leurs équipes. Les Contrats Spéciaux de Formation (CSF) en sont l'un des mécanismes, et les GIAC (groupements interprofessionnels d'aide au conseil) accompagnent les entreprises dans la construction de leurs projets de formation.",
        ],
      },
      {
        heading: "Ce qui est concerné chez Blackwire",
        paragraphs: ["Les parcours de formation à l'intelligence hybride, à l'IA et aux données peuvent être pris en charge dans le cadre des GIAC et des CSF. Concrètement, nous vous aidons sur :"],
        items: [
          { text: "L'ingénierie de formation : objectifs, programme, public, durée." },
          { text: "La préparation des pièces du dossier de remboursement." },
          { text: "La mise en œuvre de la formation en visio ou en présentiel, partout au Maroc." },
        ],
      },
      {
        heading: "Les étapes d'un dossier",
        ordered: true,
        items: [
          { title: "Identifier le besoin", text: "Le Radar Digital fait ressortir les axes à renforcer, notamment les compétences digitales et l'usage de l'IA par métier." },
          { title: "Cadrer la formation", text: "Public, objectifs, contenu, durée et modalités, avec l'ingénierie de formation nécessaire au dossier." },
          { title: "Déposer le dossier avant le démarrage", text: "En règle générale, l'accord doit être obtenu avant le début de l'action de formation : ne lancez pas la session avant d'avoir confirmé ce point." },
          { title: "Réaliser et justifier la formation", text: "Conserver les justificatifs (présence, factures) demandés par le dispositif." },
          { title: "Demander le remboursement", text: "Le remboursement intervient selon les modalités de l'organisme gestionnaire." },
        ],
      },
      {
        heading: "Les points à vérifier avant de vous engager",
        items: [
          { text: "Votre entreprise cotise-t-elle bien à la taxe de formation professionnelle, et est-elle à jour de ses obligations ?" },
          { text: "Le taux de prise en charge et les plafonds applicables à votre situation, qui peuvent évoluer : demandez-les à l'organisme gestionnaire ou à votre GIAC." },
          { text: "Le calendrier : un dossier déposé trop tard peut être refusé." },
        ],
      },
    ],
    faq: [
      {
        q: "Une formation à l'IA peut-elle être financée par les GIAC et les CSF ?",
        a: "Oui, les parcours de formation à l'intelligence hybride, à l'IA et aux données proposés par Blackwire peuvent être pris en charge dans le cadre des GIAC et des CSF, sous réserve de l'éligibilité de l'entreprise et des règles en vigueur au moment de la demande.",
      },
      {
        q: "Blackwire s'occupe-t-il du dossier de remboursement ?",
        a: "Blackwire prépare avec vous l'ingénierie de formation et les pièces du dossier de remboursement. L'éligibilité et le taux de prise en charge restent déterminés par le dispositif.",
      },
      {
        q: "Peut-on déposer le dossier après la formation ?",
        a: "En règle générale, non : l'accord doit être obtenu avant le démarrage de l'action. Vérifiez ce point auprès de l'organisme gestionnaire avant de planifier la session.",
      },
    ],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
