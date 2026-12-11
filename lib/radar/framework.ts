/**
 * Radar Digital Blackwire — référentiel d'évaluation (v2).
 *
 * Structure :
 *   5 axes × 4 critères = 20 questions.
 *   Chaque critère est noté sur une échelle de maturité à 5 niveaux inspirée
 *   du CMMI (Initial → Optimisé). Chaque niveau est décrit par un comportement
 *   observable (« behaviourally anchored »), pour limiter la subjectivité.
 *
 * Référentiels mobilisés :
 *   - EU DMA : Digital Maturity Assessment de la Commission européenne
 *     (réseau EDIH), dimensions 1 à 5.
 *   - DAMA-DMBOK 2 : gouvernance, qualité, intégration et exploitation des données.
 *   - DigComp 2.2 : référentiel européen des compétences numériques des citoyens.
 *   - Eurostat — Digital Intensity Index (enquête TIC entreprises, Décennie numérique 2030) :
 *     indicateurs d'adoption de l'ERP, du cloud et de la connexion haut débit.
 *   - ISO/IEC 11801-1 : câblage générique structuré des locaux.
 *   - ISO/IEC 27001:2022, annexe A : mesures de sécurité technologiques
 *     (sauvegarde, redondance, journalisation, surveillance, sécurité des réseaux).
 *   - DNSSI : Directive nationale de la sécurité des systèmes d'information (DGSSI, Maroc).
 *   - CMMI : modèle de maturité à 5 niveaux, utilisé pour l'échelle.
 *
 * Ce fichier ne contient que des données. Le calcul se trouve dans scoring.ts.
 */

export type AxisId = "digitalisation" | "infrastructure" | "data" | "ia" | "competences";
export type Level = 1 | 2 | 3 | 4 | 5;
export type OfferId = "audit" | "infrastructure" | "automatisation" | "formation";
export type Horizon = "0-3 mois" | "3-6 mois" | "6-12 mois";

export interface Reference {
  id: string;
  name: string;
  publisher: string;
  scope: string;
}

export interface Question {
  id: string;
  axis: AxisId;
  /** Intitulé court du critère, utilisé dans les graphiques et le PDF. */
  criterion: string;
  /** Question posée au répondant. */
  prompt: string;
  /**
   * Variante quand le périmètre est un département (`{departement}` est remplacé par son nom),
   * pour les cas où la grammaire ne suffit pas (accord du verbe). Sinon, `prompt` est adapté.
   */
  promptDepartement?: string;
  /** Les 5 niveaux, du niveau 1 (index 0) au niveau 5 (index 4). */
  levels: [string, string, string, string, string];
  /** Domaine précis du référentiel auquel le critère se rattache. */
  source: string;
  /** Action recommandée pour progresser sur ce critère. */
  action: { title: string; detail: string; horizon: Horizon; offer: OfferId };
}

export interface Axis {
  id: AxisId;
  name: string;
  short: string;
  description: string;
  references: string[];
  offer: OfferId;
}

export const REFERENCES: Reference[] = [
  {
    id: "eu-dma",
    name: "EU Digital Maturity Assessment (DMA)",
    publisher: "Commission européenne, Joint Research Centre / réseau EDIH",
    scope: "Stratégie digitale, préparation numérique, données, automatisation et IA, dimension humaine.",
  },
  {
    id: "dama",
    name: "DAMA-DMBOK 2",
    publisher: "DAMA International",
    scope: "Gouvernance, qualité, intégration, sécurité et exploitation des données.",
  },
  {
    id: "digcomp",
    name: "DigComp 2.2",
    publisher: "Commission européenne, Joint Research Centre",
    scope: "Compétences numériques : information et données, collaboration, sécurité, résolution de problèmes.",
  },
  {
    id: "eurostat-dii",
    name: "Digital Intensity Index (DII)",
    publisher: "Eurostat, enquête TIC dans les entreprises, Décennie numérique 2030",
    scope: "Adoption des technologies : ERP, services cloud, connexion haut débit, sécurité TIC.",
  },
  {
    id: "iso-11801",
    name: "ISO/IEC 11801-1",
    publisher: "ISO / IEC",
    scope: "Câblage générique structuré des locaux : topologie, catégories, recette et documentation.",
  },
  {
    id: "iso-27001",
    name: "ISO/IEC 27001:2022, annexe A",
    publisher: "ISO / IEC",
    scope: "Mesures technologiques : sauvegarde, redondance, journalisation, surveillance, sécurité des réseaux.",
  },
  {
    id: "dnssi",
    name: "DNSSI",
    publisher: "DGSSI, Direction générale de la sécurité des systèmes d'information (Maroc)",
    scope: "Directive nationale de la sécurité des systèmes d'information.",
  },
  {
    id: "cmmi",
    name: "CMMI, échelle de maturité",
    publisher: "ISACA / CMMI Institute",
    scope: "Échelle à 5 niveaux : Initial, Géré, Défini, Mesuré, Optimisé.",
  },
];

export const AXES: Axis[] = [
  {
    id: "digitalisation",
    name: "Stratégie & processus digitaux",
    short: "Stratégie",
    description: "Stratégie, échanges électroniques, dématérialisation des processus et relation client en ligne.",
    references: ["eu-dma"],
    offer: "audit",
  },
  {
    id: "infrastructure",
    name: "Infrastructure digitale",
    short: "Infra",
    description: "ERP et socle applicatif, réseau et câblage structuré, hébergement et sauvegardes, sécurité technique.",
    references: ["eu-dma", "eurostat-dii", "iso-11801", "iso-27001"],
    offer: "infrastructure",
  },
  {
    id: "data",
    name: "Maîtrise des data workflows",
    short: "Data",
    description: "Gouvernance, qualité, circulation des données entre outils et pilotage par les indicateurs.",
    references: ["dama", "eu-dma"],
    offer: "audit",
  },
  {
    id: "ia",
    name: "Automatisations & intégration IA",
    short: "Auto & IA",
    description: "Automatisation des tâches, usages de l'IA générative, IA intégrée aux métiers et encadrement.",
    references: ["eu-dma"],
    offer: "automatisation",
  },
  {
    id: "competences",
    name: "Compétences digitales de l'équipe",
    short: "Compétences",
    description: "Maîtrise des outils, culture de la donnée, cybersécurité et capacité à travailler avec l'IA.",
    references: ["digcomp", "eu-dma"],
    offer: "formation",
  },
];

export const MATURITY_LEVELS: { level: Level; name: string; summary: string }[] = [
  { level: 1, name: "Initial", summary: "Pratiques ad hoc, dépendantes des individus." },
  { level: 2, name: "Géré", summary: "Premières pratiques en place, encore partielles." },
  { level: 3, name: "Défini", summary: "Pratiques formalisées et partagées dans l'organisation." },
  { level: 4, name: "Mesuré", summary: "Pratiques pilotées par des indicateurs." },
  { level: 5, name: "Optimisé", summary: "Amélioration continue, le digital est un avantage compétitif." },
];

export const QUESTIONS: Question[] = [
  // ───────────── Axe 1 — Stratégie & processus digitaux (EU DMA, dim. 1 & 2) ─────────────
  {
    id: "D1",
    axis: "digitalisation",
    criterion: "Stratégie digitale",
    prompt: "Votre organisation a-t-elle une stratégie digitale ?",
    promptDepartement: "Le département {departement} a-t-il une stratégie digitale ?",
    levels: [
      "Aucune réflexion formalisée sur le digital.",
      "Quelques initiatives ponctuelles, portées par des individus.",
      "Une feuille de route digitale existe, avec un budget identifié.",
      "La feuille de route est suivie avec des indicateurs et revue régulièrement.",
      "Le digital est au cœur de la stratégie et fait évoluer le modèle d'affaires.",
    ],
    source: "EU DMA, Dim. 1 : Stratégie digitale de l'entreprise",
    action: {
      title: "Formaliser une feuille de route digitale",
      detail: "Prioriser 3 à 5 chantiers sur 12 mois, avec un budget, un responsable et des indicateurs de succès.",
      horizon: "0-3 mois",
      offer: "audit",
    },
  },
  {
    id: "D2",
    axis: "digitalisation",
    criterion: "Échanges électroniques",
    prompt: "Vos échanges avec l'administration, les banques et les fournisseurs sont-ils électroniques ?",
    levels: [
      "Courriers, chèques et dépôts au guichet.",
      "Les déclarations obligatoires sont en ligne, souvent faites par un tiers ; le reste reste papier.",
      "Télédéclarations, virements et factures envoyées par voie électronique, de façon systématique.",
      "Factures structurées, paiement en ligne et rapprochement bancaire automatisé.",
      "Échanges de bout en bout automatisés (EDI, API bancaires), reliés à l'outil de gestion.",
    ],
    source: "EU DMA, Dim. 2 : Préparation numérique (e-administration, e-commerce)",
    action: {
      title: "Généraliser les échanges électroniques",
      detail: "Télédéclarations, virements et factures électroniques, puis rapprochement bancaire automatique dans votre outil de gestion.",
      horizon: "3-6 mois",
      offer: "automatisation",
    },
  },
  {
    id: "D3",
    axis: "digitalisation",
    criterion: "Dématérialisation",
    prompt: "Vos processus internes (devis, factures, dossiers, validations) sont-ils dématérialisés ?",
    levels: [
      "Majoritairement sur papier, avec signatures manuscrites.",
      "Documents numérisés, mais circuits manuels (impression, e-mail).",
      "Les principaux processus sont numériques de bout en bout.",
      "Quasi zéro papier : signature électronique et archivage numérique.",
      "Processus 100 % numériques, mesurés et améliorés en continu.",
    ],
    source: "EU DMA, Dim. 2 : Préparation numérique",
    action: {
      title: "Dématérialiser un premier processus critique",
      detail: "Commencer par le circuit le plus chronophage (facturation, dossiers, validations) : formulaires, signature électronique, archivage.",
      horizon: "0-3 mois",
      offer: "automatisation",
    },
  },
  {
    id: "D4",
    axis: "digitalisation",
    criterion: "Relation client en ligne",
    prompt: "Vos clients ou patients peuvent-ils interagir avec vous en ligne ?",
    levels: [
      "Uniquement par téléphone ou en présentiel.",
      "Site vitrine et réseaux sociaux, sans interaction possible.",
      "Contact, prise de rendez-vous ou commande en ligne.",
      "Parcours complet en ligne : paiement, suivi, espace client.",
      "Expérience omnicanale personnalisée grâce aux données clients.",
    ],
    source: "EU DMA, Dim. 2 : Préparation numérique",
    action: {
      title: "Ouvrir un parcours client en ligne",
      detail: "Prise de rendez-vous, devis ou commande en ligne, reliés à votre outil de gestion pour éviter les ressaisies.",
      horizon: "3-6 mois",
      offer: "automatisation",
    },
  },

  // ───────────── Axe 2 — Infrastructure digitale (EU DMA dim. 2, Eurostat DII, ISO/IEC 11801, ISO/IEC 27001) ─────────────
  {
    id: "INF1",
    axis: "infrastructure",
    criterion: "ERP & socle applicatif",
    prompt: "Avec quels outils gérez-vous votre activité (ventes, achats, stocks, dossiers, facturation) ?",
    levels: [
      "Papier, cahiers ou fichiers isolés sur des postes individuels.",
      "Tableurs partagés et quelques logiciels indépendants.",
      "Un ERP ou un logiciel métier couvre les activités principales.",
      "L'ERP est intégré aux autres outils, partage une base commune et reste à jour.",
      "Plateforme unifiée, paramétrée, maintenue et optimisée en continu.",
    ],
    source: "Eurostat DII, usage d'un ERP ; EU DMA, Dim. 2 : Préparation numérique",
    action: {
      title: "Déployer ou consolider un ERP",
      detail: "Choisir un ERP adapté à votre taille (conforme DGI), reprendre les données existantes et y raccorder ventes, achats, stocks et comptabilité.",
      horizon: "3-6 mois",
      offer: "infrastructure",
    },
  },
  {
    id: "INF2",
    axis: "infrastructure",
    criterion: "Réseau & câblage",
    prompt: "Comment sont conçus votre réseau et votre câblage (bureaux, ateliers, entrepôts) ?",
    levels: [
      "Câblage improvisé, multiprises et box opérateur ; personne ne sait ce qui est branché où.",
      "Le réseau fonctionne mais n'est pas documenté ; coupures et Wi-Fi inégal.",
      "Câblage structuré (catégorie 6 ou plus), baie de brassage étiquetée, Wi-Fi professionnel.",
      "Câblage recetté par des mesures, plans à jour, réseau segmenté et lien internet de secours.",
      "Réseau redondant, supervisé et dimensionné pour la suite (IoT, vidéosurveillance, OT).",
    ],
    source: "ISO/IEC 11801-1, Câblage générique structuré ; Eurostat DII, connexion haut débit",
    action: {
      title: "Remettre à niveau le câblage et le réseau",
      detail: "Auditer l'existant, poser un câblage structuré conforme ISO/IEC 11801, étiqueter la baie, segmenter le réseau et ajouter un lien de secours.",
      horizon: "3-6 mois",
      offer: "infrastructure",
    },
  },
  {
    id: "INF3",
    axis: "infrastructure",
    criterion: "Hébergement & sauvegardes",
    prompt: "Où sont hébergés vos outils et vos données, et comment sont-ils sauvegardés ?",
    levels: [
      "Sur les postes individuels, sans sauvegarde organisée.",
      "Un serveur ou un NAS local, sauvegardé de temps en temps, à la main.",
      "Sauvegardes automatiques quotidiennes, dont une copie hors site ou dans le cloud.",
      "Règle 3-2-1 appliquée, restaurations testées, durées d'interruption tolérables définies.",
      "Architecture cloud ou hybride résiliente, plan de reprise d'activité testé chaque année.",
    ],
    source: "ISO/IEC 27001:2022, A.8.13 Sauvegarde, A.8.14 Redondance ; Eurostat DII, services cloud",
    action: {
      title: "Sécuriser les sauvegardes et la continuité",
      detail: "Automatiser les sauvegardes avec une copie hors site, tester une restauration complète et écrire un plan de reprise d'activité.",
      horizon: "0-3 mois",
      offer: "infrastructure",
    },
  },
  {
    id: "INF4",
    axis: "infrastructure",
    criterion: "Sécurité & supervision",
    prompt: "Comment votre infrastructure informatique est-elle protégée et surveillée ?",
    levels: [
      "Pas de pare-feu dédié ; mises à jour et antivirus laissés à chacun.",
      "Pare-feu de la box et antivirus ; mises à jour faites quand on y pense.",
      "Pare-feu professionnel, mises à jour planifiées, comptes administrateurs séparés.",
      "Inventaire du parc, journaux centralisés et alertes, correctifs suivis selon un calendrier.",
      "Supervision continue (SOC ou service managé), tests d'intrusion, amélioration continue.",
    ],
    source: "ISO/IEC 27001:2022, A.8.15 Journalisation, A.8.16 Surveillance, A.8.20 Sécurité des réseaux ; DNSSI (DGSSI)",
    action: {
      title: "Protéger et superviser l'infrastructure",
      detail: "Installer un pare-feu professionnel, inventorier le parc, planifier les correctifs et centraliser les alertes de sécurité.",
      horizon: "0-3 mois",
      offer: "infrastructure",
    },
  },

  // ───────────── Axe 3 — Data workflows (DAMA-DMBOK, EU DMA dim. 4) ─────────────
  {
    id: "DT1",
    axis: "data",
    criterion: "Gouvernance des données",
    prompt: "Qui est responsable des données de l'organisation (clients, produits, patients, finances) ?",
    promptDepartement: "Qui est responsable des données du département {departement} (clients, produits, patients, finances) ?",
    levels: [
      "Personne : chacun gère ses propres fichiers.",
      "Des responsabilités informelles, selon les personnes.",
      "Des responsables sont désignés pour les données clés.",
      "Des règles documentées (accès, conservation, conformité loi 09-08) sont appliquées.",
      "Gouvernance pilotée, auditée et reliée à la stratégie.",
    ],
    source: "DAMA-DMBOK 2, Gouvernance des données ; EU DMA, Dim. 4",
    action: {
      title: "Nommer des responsables de données",
      detail: "Désigner un responsable par domaine (clients, produits, finances), et écrire les règles d'accès et de conservation (loi 09-08).",
      horizon: "0-3 mois",
      offer: "audit",
    },
  },
  {
    id: "DT2",
    axis: "data",
    criterion: "Qualité des données",
    prompt: "Quelle confiance accordez-vous à la qualité de vos données ?",
    levels: [
      "Doublons et erreurs fréquents, jamais mesurés.",
      "Corrections ponctuelles quand un problème apparaît.",
      "Contrôles réguliers sur les données critiques.",
      "Qualité mesurée par des indicateurs, avec un processus de correction.",
      "Qualité garantie dès la saisie : contrôles automatiques, référentiels uniques.",
    ],
    source: "DAMA-DMBOK 2, Qualité des données",
    action: {
      title: "Fiabiliser les données critiques",
      detail: "Dédoublonner les bases clients et produits, imposer des champs obligatoires et des listes de valeurs à la saisie.",
      horizon: "0-3 mois",
      offer: "audit",
    },
  },
  {
    id: "DT3",
    axis: "data",
    criterion: "Flux entre outils",
    prompt: "Comment les données circulent-elles entre vos différents outils ?",
    levels: [
      "Par ressaisie manuelle d'un outil à l'autre.",
      "Par exports et imports de fichiers (Excel, CSV) faits à la main.",
      "Quelques connecteurs automatiques entre les outils principaux.",
      "Flux majoritairement automatisés (API, connecteurs) et surveillés.",
      "Architecture de données intégrée, en temps réel et documentée.",
    ],
    source: "DAMA-DMBOK 2, Intégration et interopérabilité",
    action: {
      title: "Connecter les outils entre eux",
      detail: "Cartographier les ressaisies, puis les remplacer par des connecteurs ou des API, en commençant par les flux les plus fréquents.",
      horizon: "3-6 mois",
      offer: "automatisation",
    },
  },
  {
    id: "DT4",
    axis: "data",
    criterion: "Pilotage par la donnée",
    prompt: "Comment vos décisions s'appuient-elles sur les chiffres ?",
    levels: [
      "Décisions à l'intuition, avec peu de chiffres.",
      "Rapports produits manuellement, de temps en temps.",
      "Tableaux de bord réguliers sur les indicateurs clés.",
      "Tableaux de bord automatisés, partagés et utilisés en réunion.",
      "Analyses prédictives qui orientent les décisions.",
    ],
    source: "DAMA-DMBOK 2, Business intelligence ; EU DMA, Dim. 4",
    action: {
      title: "Mettre en place un tableau de bord de pilotage",
      detail: "Définir 5 à 8 indicateurs clés et les alimenter automatiquement depuis vos outils, avec une revue mensuelle.",
      horizon: "3-6 mois",
      offer: "audit",
    },
  },

  // ───────────── Axe 4 — Automatisations & IA (EU DMA dim. 5) ─────────────
  {
    id: "IA1",
    axis: "ia",
    criterion: "Automatisation des tâches",
    prompt: "Les tâches répétitives (relances, saisies, notifications, rapports) sont-elles automatisées ?",
    levels: [
      "Tout est fait à la main.",
      "Quelques automatisations simples : modèles, règles e-mail, macros.",
      "Des workflows automatisés sur des processus clés.",
      "Automatisation étendue et supervisée (no-code, RPA, intégrations).",
      "Processus automatisés de bout en bout, optimisés en continu.",
    ],
    source: "EU DMA, Dim. 5 : Automatisation et intelligence artificielle",
    action: {
      title: "Automatiser trois tâches répétitives",
      detail: "Identifier les tâches les plus fréquentes (relances, saisies, notifications) et les automatiser avec des workflows supervisés.",
      horizon: "0-3 mois",
      offer: "automatisation",
    },
  },
  {
    id: "IA2",
    axis: "ia",
    criterion: "Usage de l'IA générative",
    prompt: "Comment l'IA générative (assistants conversationnels, rédaction, synthèse) est-elle utilisée ?",
    levels: [
      "Aucun usage.",
      "Usage individuel non encadré, avec des comptes personnels.",
      "Des outils d'IA fournis par l'organisation, pour quelques usages.",
      "Usages identifiés par métier, avec des outils validés et partagés.",
      "L'IA est un réflexe dans tous les métiers, avec des gains mesurés.",
    ],
    source: "EU DMA, Dim. 5 : Automatisation et intelligence artificielle",
    action: {
      title: "Déployer un assistant IA encadré",
      detail: "Fournir un outil d'IA professionnel (données protégées) et documenter 5 cas d'usage par métier.",
      horizon: "0-3 mois",
      offer: "automatisation",
    },
  },
  {
    id: "IA3",
    axis: "ia",
    criterion: "IA intégrée aux métiers",
    prompt: "L'IA est-elle intégrée à vos processus métier (tri de documents, prévision, assistants, analyse) ?",
    levels: [
      "Pas du tout.",
      "Des idées ou des tests restés sans suite.",
      "Un premier cas d'usage en production.",
      "Plusieurs cas d'usage en production, avec un retour sur investissement suivi.",
      "Un portefeuille de cas d'usage IA géré, reliant données et processus.",
    ],
    source: "EU DMA, Dim. 5 : Automatisation et intelligence artificielle",
    action: {
      title: "Lancer un premier cas d'usage IA en production",
      detail: "Choisir un cas à fort volume et faible risque (tri de documents, réponses types, extraction de données) et mesurer le gain de temps.",
      horizon: "3-6 mois",
      offer: "automatisation",
    },
  },
  {
    id: "IA4",
    axis: "ia",
    criterion: "Encadrement de l'IA",
    prompt: "L'usage de l'IA est-il encadré (règles, confidentialité des données, contrôle humain) ?",
    levels: [
      "Aucune règle.",
      "Des consignes orales.",
      "Une charte d'usage écrite : données autorisées, outils validés.",
      "La charte est appliquée, avec revue humaine des résultats critiques et suivi des risques.",
      "Gouvernance IA complète : inventaire, évaluation des risques, audits.",
    ],
    source: "EU DMA, Dim. 3 & 5 : digitalisation centrée sur l'humain, IA",
    action: {
      title: "Rédiger une charte d'usage de l'IA",
      detail: "Préciser les données autorisées, les outils validés et les cas où une vérification humaine est obligatoire.",
      horizon: "0-3 mois",
      offer: "formation",
    },
  },

  // ───────────── Axe 5 — Compétences (DigComp 2.2, EU DMA dim. 3) ─────────────
  {
    id: "C1",
    axis: "competences",
    criterion: "Outils & collaboration",
    prompt: "Comment l'équipe maîtrise-t-elle les outils numériques et la collaboration en ligne ?",
    levels: [
      "L'équipe a des difficultés avec les outils de base.",
      "Usage basique (e-mail, bureautique), avec une dépendance à quelques personnes.",
      "La majorité utilise les outils collaboratifs : cloud, visio, documents partagés.",
      "Tout le monde collabore efficacement en ligne ; des référents aident les autres.",
      "L'équipe adopte et optimise elle-même de nouveaux outils.",
    ],
    source: "DigComp 2.2, Domaine 2 : Communication et collaboration",
    action: {
      title: "Désigner des référents digitaux",
      detail: "Former un référent par équipe, qui accompagne ses collègues sur les outils collaboratifs du quotidien.",
      horizon: "0-3 mois",
      offer: "formation",
    },
  },
  {
    id: "C2",
    axis: "competences",
    criterion: "Culture de la donnée",
    prompt: "L'équipe sait-elle lire, analyser et utiliser des données dans son travail ?",
    levels: [
      "Les chiffres sont l'affaire d'une seule personne.",
      "Quelques personnes savent lire et analyser des données.",
      "Les managers savent exploiter des tableaux de bord.",
      "La majorité sait chercher, évaluer et utiliser des données.",
      "Culture data généralisée : chacun argumente avec des données.",
    ],
    source: "DigComp 2.2, Domaine 1 : Maîtrise de l'information et des données",
    action: {
      title: "Former les managers à la lecture des données",
      detail: "Ateliers pratiques sur vos propres tableaux de bord : lire un indicateur, détecter une anomalie, décider.",
      horizon: "3-6 mois",
      offer: "formation",
    },
  },
  {
    id: "C3",
    axis: "competences",
    criterion: "Cybersécurité",
    prompt: "Quel est le niveau de sensibilisation de l'équipe à la cybersécurité et à la protection des données ?",
    levels: [
      "Aucune sensibilisation ; les mots de passe sont partagés.",
      "Des consignes ponctuelles, après un incident.",
      "Sensibilisation annuelle ; les bonnes pratiques sont connues (double authentification, hameçonnage).",
      "Formations régulières, tests d'hameçonnage, règles appliquées.",
      "Culture de sécurité ancrée, mesurée et améliorée.",
    ],
    source: "DigComp 2.2, Domaine 4 : Sécurité",
    action: {
      title: "Sécuriser les accès et sensibiliser l'équipe",
      detail: "Activer la double authentification partout, utiliser un gestionnaire de mots de passe et organiser une session anti-hameçonnage.",
      horizon: "0-3 mois",
      offer: "formation",
    },
  },
  {
    id: "C4",
    axis: "competences",
    criterion: "Formation & intelligence hybride",
    prompt: "Comment l'équipe se forme-t-elle au digital et au travail avec l'IA ?",
    levels: [
      "Aucune formation digitale.",
      "Formations ponctuelles, à l'initiative de chacun.",
      "Un plan de formation digital annuel.",
      "Des parcours par métier incluant l'IA (formulation des demandes, esprit critique, vérification).",
      "Apprentissage continu : l'équipe sait collaborer avec l'IA (intelligence hybride).",
    ],
    source: "DigComp 2.2, Domaine 5 : Résolution de problèmes ; EU DMA, Dim. 3",
    action: {
      title: "Lancer un parcours « intelligence hybride »",
      detail: "Former chaque métier à travailler avec l'IA : bien formuler une demande, vérifier, garder le jugement humain.",
      horizon: "3-6 mois",
      offer: "formation",
    },
  },
];

export interface Sector {
  id: string;
  label: string;
  examples: string;
  /** Poids de chaque axe dans le score global (somme = 1). */
  weights: Record<AxisId, number>;
  rationale: string;
}

/**
 * Pondération par secteur — hypothèses Blackwire v2.
 * Ces poids sont des choix d'expert, à recalibrer quand les données collectées
 * le permettront. Ils sont affichés au répondant pour rester transparents.
 */
export const SECTORS: Sector[] = [
  {
    id: "sante",
    label: "Santé",
    examples: "Médecins, cliniques, laboratoires, paramédical",
    weights: { digitalisation: 0.2, infrastructure: 0.2, data: 0.3, ia: 0.1, competences: 0.2 },
    rationale: "Données de santé sensibles : la maîtrise des données et la sécurité de l'infrastructure pèsent davantage, l'IA est à introduire avec prudence.",
  },
  {
    id: "liberal",
    label: "Professions libérales & expertise",
    examples: "Experts-comptables, architectes, avocats, cabinets de conseil",
    weights: { digitalisation: 0.25, infrastructure: 0.15, data: 0.2, ia: 0.2, competences: 0.2 },
    rationale: "Activité centrée sur les documents : la dématérialisation et l'automatisation créent le plus de valeur.",
  },
  {
    id: "industrie",
    label: "Industrie & production",
    examples: "PME manufacturières, sous-traitance automobile et aéronautique",
    weights: { digitalisation: 0.15, infrastructure: 0.3, data: 0.25, ia: 0.15, competences: 0.15 },
    rationale: "Flux de production à synchroniser : l'ERP, le réseau des sites et l'intégration des données sont déterminants.",
  },
  {
    id: "logistique",
    label: "Logistique & transport",
    examples: "Transitaires, transporteurs, entrepôts, flottes",
    weights: { digitalisation: 0.2, infrastructure: 0.3, data: 0.25, ia: 0.15, competences: 0.1 },
    rationale: "Suivi des flux, des stocks et des véhicules en temps réel : l'infrastructure et la circulation des données font la performance.",
  },
  {
    id: "retail",
    label: "Retail & e-commerce",
    examples: "Commerce, vente en ligne, franchises",
    weights: { digitalisation: 0.25, infrastructure: 0.2, data: 0.2, ia: 0.2, competences: 0.15 },
    rationale: "La relation client en ligne, la disponibilité des systèmes de vente et la personnalisation par les données font la différence.",
  },
  {
    id: "agro",
    label: "Agroalimentaire & agro-industrie",
    examples: "Transformation, coopératives, exportateurs agricoles",
    weights: { digitalisation: 0.15, infrastructure: 0.2, data: 0.3, ia: 0.15, competences: 0.2 },
    rationale: "Traçabilité des lots, contrôle qualité et suivi des stocks : les données et leur fiabilité sont au cœur de la valeur.",
  },
  {
    id: "btp",
    label: "BTP & immobilier",
    examples: "Construction, promotion immobilière, gestion de chantiers",
    weights: { digitalisation: 0.3, infrastructure: 0.2, data: 0.15, ia: 0.1, competences: 0.25 },
    rationale: "Devis, factures, achats et suivi de chantiers multi-sites : la dématérialisation des documents et la montée en compétences sont prioritaires.",
  },
  {
    id: "hotellerie",
    label: "Hôtellerie & tourisme",
    examples: "Hôtels, riads, agences de voyages, restauration",
    weights: { digitalisation: 0.3, infrastructure: 0.15, data: 0.25, ia: 0.15, competences: 0.15 },
    rationale: "Parcours de réservation en ligne et connaissance des clients : la relation digitale et l'exploitation des données font la différence.",
  },
  {
    id: "services",
    label: "Services B2B",
    examples: "Agences, sociétés de services, BPO, associations privées",
    weights: { digitalisation: 0.25, infrastructure: 0.15, data: 0.2, ia: 0.15, competences: 0.25 },
    rationale: "La dématérialisation des processus et la montée en compétences des équipes sont prioritaires.",
  },
  {
    id: "autre",
    label: "Autre secteur",
    examples: "",
    weights: { digitalisation: 0.2, infrastructure: 0.2, data: 0.2, ia: 0.2, competences: 0.2 },
    rationale: "Pondération égale entre les 5 axes, comme dans l'EU DMA.",
  },
];

export const COMPANY_SIZES = [
  { id: "1-9", label: "1 à 9 personnes" },
  { id: "10-49", label: "10 à 49 personnes" },
  { id: "50-249", label: "50 à 249 personnes" },
  { id: "250+", label: "250 personnes et plus" },
] as const;

export const ROLES = [
  "Dirigeant / Gérant",
  "Associé / Praticien",
  "Direction (DAF, DSI, DRH…)",
  "Manager opérationnel",
  "Autre",
] as const;

export const OFFERS: Record<OfferId, { step: number; name: string; promise: string }> = {
  audit: {
    step: 1,
    name: "Audit digital",
    promise: "Un consultant analyse vos processus et vos données, et construit avec vous la feuille de route chiffrée.",
  },
  infrastructure: {
    step: 2,
    name: "Infrastructure & ERP",
    promise: "Nous déployons votre socle : ERP, câblage structuré, réseau, hébergement et sécurité, pour des systèmes fiables et documentés.",
  },
  automatisation: {
    step: 3,
    name: "Automatisation & intégration IA",
    promise: "Nous connectons vos outils, automatisons les tâches répétitives et mettons l'IA en production, de façon encadrée.",
  },
  formation: {
    step: 4,
    name: "Formation à l'intelligence hybride",
    promise: "Vos équipes apprennent à travailler avec l'IA et les données, en gardant le jugement humain au centre.",
  },
};

export const FRAMEWORK_VERSION = "2.0";
