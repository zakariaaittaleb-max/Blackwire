# Mesure d'audience, SEO et GEO : blackwire.ma

Ce guide explique ce qui est installé dans le code, ce qu'il reste à configurer dans les comptes Google et Bing, et les bonnes pratiques pour rester visible dans Google **et** dans les moteurs génératifs (ChatGPT, Claude, Perplexity, Gemini, Copilot), c'est-à-dire le GEO (*Generative Engine Optimization*).

---

## 1. Google Tag Manager + Google Analytics 4

### Ce que fait le code

| Élément | Fichier |
| --- | --- |
| Chargement de GTM après l'hydratation (sans ralentir le premier affichage) | `components/analytics/Analytics.tsx` |
| Consent Mode v2 : tout refusé par défaut, choix mémorisé 13 mois | `lib/analytics.ts`, script en tête de `app/layout.tsx` |
| Bandeau Accepter / Refuser, lien « Gérer les cookies » dans le pied de page | `components/analytics/ConsentBanner.tsx` |
| Événements envoyés au `dataLayer` | voir le tableau ci-dessous |
| Mention dans la politique de confidentialité (affichée seulement si la mesure est active) | `app/politique-confidentialite/page.tsx` |

Si `NEXT_PUBLIC_GTM_ID` est défini vide et qu'aucun `NEXT_PUBLIC_GA_ID` n'est fourni, **rien n'est chargé** et aucun bandeau n'apparaît.

### Étapes à faire (une seule fois)

1. **Créer la propriété GA4** sur <https://analytics.google.com> : Admin > Créer > Propriété « Blackwire », fuseau Casablanca, devise MAD. Ajouter un flux Web `https://blackwire.ma`. Noter l'**ID de mesure** `G-XXXXXXXXXX`.
   Dans *Paramètres des données > Conservation*, choisir 14 mois.
2. **Créer le conteneur GTM** sur <https://tagmanager.google.com> : compte « Blackwire », conteneur Web `blackwire.ma`. Noter l'**ID** `GTM-XXXXXXX`.
3. **Dans GTM, ajouter la balise GA4** :
   - Balises > Nouvelle > *Balise Google* ; ID de la balise : `G-XXXXXXXXXX` ; déclencheur : *Initialization - All Pages*.
   - Paramètres avancés > *Paramètres de consentement* > « Exiger un consentement supplémentaire » : `analytics_storage`. Ainsi, rien n'est envoyé à Google tant que le visiteur n'a pas accepté (mode « basique »).
   - Activer aussi *Admin > Paramètres du conteneur > Activer la vue d'ensemble du consentement*.
4. **Dans GTM, transformer les événements du site en événements GA4** :
   - Variables > Nouvelle > *Variable de couche de données* pour chacun : `form`, `sector`, `size`, `rdv_mode`, `subject`, `method`, `step`, `page`.
   - Déclencheur *Événement personnalisé* `generate_lead` + balise *Événement GA4* nommée `generate_lead` avec les paramètres `form`, `sector`, `size`, `rdv_mode`, `subject`.
   - Même chose pour `contact_click` (paramètres `method`, `page`) et `radar_step` (paramètre `step`).
   - Dans GA4 : Admin > Événements clés > marquer `generate_lead` comme **événement clé** (conversion).
5. **Publier** le conteneur GTM (bouton *Envoyer*).
6. **Identifiant dans le site** : le conteneur `GTM-5VFXWW2L` est inscrit dans `lib/analytics.ts` (`DEFAULT_GTM_ID`). Pour en changer sans modifier le code, définir `NEXT_PUBLIC_GTM_ID` sur Vercel (Settings > Environment Variables) puis redéployer ; une valeur vide désactive la mesure.
7. **Vérifier** : *Aperçu* dans GTM (Tag Assistant) sur blackwire.ma, accepter le bandeau, faire un Radar de test, puis GA4 > Rapports > Temps réel.

> GA4 sans GTM : définir `NEXT_PUBLIC_GTM_ID` vide et `NEXT_PUBLIC_GA_ID = G-XXXXXXXXXX`. Tant qu'un conteneur GTM est actif, `NEXT_PUBLIC_GA_ID` est ignoré pour ne pas compter deux fois chaque visite.

### Événements envoyés

| Événement | Quand | Paramètres |
| --- | --- | --- |
| `generate_lead` | Radar envoyé avec succès, ou formulaire de contact envoyé | `form` (`radar` / `contact`), `sector`, `size`, `rdv_mode`, `subject` |
| `radar_step` | Chaque écran du Radar : `intro`, `profile`, `questions`, `gate`, `results` | `step` |
| `contact_click` | Clic sur WhatsApp, téléphone ou e-mail, n'importe où sur le site | `method`, `page` |
| `consent_update` | Choix dans le bandeau | `analytics_storage` |

Règle : **aucune donnée personnelle** (nom, e-mail, téléphone) n'est envoyée. C'est interdit par les conditions de Google Analytics et par la loi 09-08.

Rapport utile dans GA4 : *Explorer > Exploration de l'entonnoir* avec les étapes `radar_step` = intro → profile → questions → gate → `generate_lead`. Il montre où les visiteurs abandonnent le Radar.

---

## 2. Outils gratuits d'évaluation SEO

### Audit intégré au projet : `npm run seo:audit`

```bash
npm run seo:audit
```

```bash
npm run seo:audit -- http://localhost:3000 --verbose
```

Le script (`scripts/seo-audit.ts`, aucune dépendance) lit `sitemap.xml` puis contrôle chaque page : code HTTP, temps de réponse, langue, titre et description (longueur, doublons), indexabilité, canonical, H1 unique, Open Graph, attributs `alt`, validité du JSON-LD, texte réellement présent dans le HTML ; et pour le site : `robots.txt`, sitemap, `llms.txt`, robots IA autorisés, réponse 404. Il donne une note sur 100 et sort en erreur s'il trouve un problème bloquant (utilisable en CI).

État au moment de l'installation : **99/100**, 0 erreur. Les 2 avertissements (/radar et /contact ont peu de texte) sont normaux pour un questionnaire et un formulaire.

### Outils Google et Bing (gratuits, à connecter une fois)

| Outil | À quoi il sert | Mise en place |
| --- | --- | --- |
| **Google Search Console** <https://search.google.com/search-console> | Pages indexées, requêtes tapées, clics, erreurs, Core Web Vitals réels | Ajouter la propriété *Domaine* `blackwire.ma` (enregistrement DNS TXT, le plus robuste) ; ou *Préfixe d'URL* avec la balise HTML : copier la valeur `content` dans `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` sur Vercel et redéployer. Puis *Sitemaps* > envoyer `https://blackwire.ma/sitemap.xml`. Associer ensuite Search Console à GA4 (Admin > Associations). |
| **Bing Webmaster Tools** <https://www.bing.com/webmasters> | Indexation Bing, qui alimente aussi **Copilot et la recherche de ChatGPT** : important pour le GEO | « Importer depuis Google Search Console » (le plus rapide), ou balise : `NEXT_PUBLIC_BING_SITE_VERIFICATION`. Activer *IndexNow*. |
| **PageSpeed Insights** <https://pagespeed.web.dev> | Score Lighthouse SEO, performance, accessibilité, sur mobile | Coller l'URL ; viser 90+ partout. |
| **Rich Results Test** <https://search.google.com/test/rich-results> | Vérifie que FAQ, Organisation et Service sont bien lus par Google | Tester `/` et `/radar`. |
| **Schema Markup Validator** <https://validator.schema.org> | Validation schema.org complète | Idem. |

Routine conseillée : Search Console une fois par semaine (requêtes et pages), `npm run seo:audit` avant chaque mise en production qui touche au contenu.

---

## 3. GEO : être cité par les moteurs génératifs

### Ce qui est en place

- **Données structurées JSON-LD** (`lib/seo/schema.ts`) : `Organization` + `ProfessionalService` (nom, contact, zone servie, domaines d'expertise, offres), `WebSite`, `Service` (Radar Digital, gratuit, 5 axes), `FAQPage` (les 7 questions de l'accueil), `BreadcrumbList`. Les IA s'en servent pour identifier une entité sans ambiguïté.
- **`/llms.txt`** (`app/llms.txt/route.ts`) : résumé Markdown du site pour les assistants IA, généré à partir des mêmes données que les pages, donc jamais en décalage.
- **`robots.txt`** : autorise explicitement GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, Bingbot et CCBot.
- **Guides** (`/guides`, données dans `lib/content/guides.ts`) : une page par question de dirigeant, réponse en première phrase, balisage `Article` (auteur, dates de publication et de mise à jour) + `FAQPage` + `BreadcrumbList`, reprises automatiquement dans `sitemap.xml` et `/llms.txt`. Pour ajouter un guide : ajouter une entrée dans `GUIDES` (titre ≤ 65 caractères, description 70-160), puis `npm run seo:audit`.
- **Contenu servi dans le HTML** : /radar affiche désormais son introduction (titre H1 et description) sans JavaScript ; beaucoup de robots IA n'exécutent pas le JS.
- **Image de partage** générée (`app/opengraph-image.tsx`), titres et descriptions tous dans les longueurs recommandées, `lastmod` dans le sitemap.

### Bonnes pratiques à suivre dans le temps

1. **Répondre à des questions précises, en clair, dès la première phrase.** Les moteurs génératifs extraient des passages : un paragraphe qui commence par la réponse (« Le Radar Digital est un diagnostic gratuit de 5 minutes qui… ») est cité plus souvent qu'un texte d'accroche.
2. **Donner des faits vérifiables** : chiffres, référentiels nommés (EU DMA, DAMA-DMBOK, DigComp, ISO/IEC 27001…), dates, villes. C'est déjà la force du site ; à garder dans chaque nouveau texte.
3. **Créer des pages qui répondent aux requêtes réelles** des dirigeants marocains, par exemple : « Comment financer une formation IA avec le GIAC ou un CSF ? », « Quel ERP pour une PME au Maroc ? », « Comment mesurer la maturité digitale d'une entreprise ? ». Une page par question, 600 à 1 200 mots, avec une FAQ et le balisage `FAQPage`. Regarder les requêtes dans Search Console pour choisir les sujets.
4. **Montrer qui parle (E-E-A-T)** : une page « À propos » avec les consultants, leur parcours, leurs certifications ; des études de cas chiffrées et datées ; l'auteur et la date sur chaque article.
5. **Exister ailleurs que sur le site** : les IA recoupent les sources. Créer et remplir la **fiche Google Business Profile** (Casablanca), une page **LinkedIn** entreprise, être présent dans des annuaires marocains sérieux et la presse spécialisée. Ajouter ensuite ces liens dans `company.social` (`config/company.ts`) : ils apparaîtront automatiquement en `sameAs` dans le JSON-LD.
6. **Garder les informations cohérentes partout** : même nom, même téléphone, même adresse (NAP) sur le site, Google, LinkedIn et annuaires. Renseigner l'adresse, le RC et l'ICE dans `config/company.ts` dès qu'ils sont connus : ils renforcent la confiance et sont repris par les pages légales et le JSON-LD.
7. **Mettre à jour** : modifier `CONTENT_UPDATED` dans `app/sitemap.ts` quand un texte change ; un contenu daté et récent est préféré.
8. **Mesurer la visibilité IA** : une fois par mois, poser à ChatGPT, Perplexity, Gemini et Copilot les questions cibles (« meilleur cabinet de transformation digitale au Maroc », « diagnostic de maturité digitale gratuit Maroc »…) et noter si Blackwire est cité. Dans GA4, les visites venant de `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com` apparaissent dans *Acquisition > Acquisition de trafic* (source / support) : créer un groupe de canaux « IA » pour les suivre.
9. **Ne jamais cacher de texte** ni écrire pour les robots : ce que lisent les IA doit être exactement ce que lit le visiteur.
