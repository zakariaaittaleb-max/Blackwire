/**
 * Mesure d'audience : Google Tag Manager (recommandé) ou Google Analytics 4 en direct.
 *
 * Le conteneur GTM de production est inscrit ci-dessous (DEFAULT_GTM_ID) ; des variables
 * d'environnement publiques permettent d'en changer :
 *   NEXT_PUBLIC_GTM_ID  conteneur GTM, « GTM-XXXXXXX ». GA4 se configure alors DANS GTM.
 *                       Une valeur vide ("") désactive toute mesure.
 *   NEXT_PUBLIC_GA_ID   flux GA4, « G-XXXXXXXXXX ». Utilisé seul uniquement si aucun GTM
 *                       n'est défini, pour éviter de compter deux fois chaque visite.
 * Sans aucune des deux, rien n'est chargé et la bannière de consentement ne s'affiche pas.
 *
 * Consentement (Consent Mode v2) : tout est refusé par défaut ; seul analytics_storage passe
 * à « granted » quand le visiteur accepte. Le site n'a pas de publicité : ad_* restent refusés.
 */

const clean = (v: string | undefined, pattern: RegExp) => (v && pattern.test(v.trim()) ? v.trim() : null);

/** Conteneur GTM de blackwire.ma. Un identifiant public : il peut figurer dans le code. */
const DEFAULT_GTM_ID = "GTM-5VFXWW2L";

export const GTM_ID = clean(process.env.NEXT_PUBLIC_GTM_ID ?? DEFAULT_GTM_ID, /^GTM-[A-Z0-9]+$/);
export const GA_ID = GTM_ID ? null : clean(process.env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]+$/);
export const ANALYTICS_ENABLED = Boolean(GTM_ID || GA_ID);

/** Choix du visiteur, gardé 13 mois au plus (recommandation usuelle pour un consentement). */
export const CONSENT_KEY = "bw-consent";
export const CONSENT_MAX_AGE_MS = 395 * 24 * 3600 * 1000;
/** Événement DOM pour rouvrir la bannière (lien « Gérer les cookies » du pied de page). */
export const OPEN_CONSENT_EVENT = "bw:open-consent";

export type ConsentChoice = "granted" | "denied";

type DataLayerWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

/** window.gtag est défini par consentBootstrapScript(), exécuté avant tout le reste. */
function gtag(...args: unknown[]) {
  if (typeof window === "undefined") return;
  (window as DataLayerWindow).gtag?.(...args);
}

export function readConsent(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const { v, t } = JSON.parse(raw) as { v: ConsentChoice; t: number };
    if ((v !== "granted" && v !== "denied") || Date.now() - t > CONSENT_MAX_AGE_MS) return null;
    return v;
  } catch {
    return null;
  }
}

export function saveConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: choice, t: Date.now() }));
  } catch {
    /* stockage indisponible : le choix vaut pour la page en cours */
  }
  gtag("consent", "update", { analytics_storage: choice });
  track("consent_update", { analytics_storage: choice });
}

/**
 * Envoie un événement dans le dataLayer. Dans GTM, créez un déclencheur « Événement
 * personnalisé » portant le même nom. Les noms suivent les événements recommandés GA4
 * quand il en existe un (generate_lead).
 * Ne jamais y mettre de donnée personnelle (nom, e-mail, téléphone).
 */
export function track(event: string, params: Record<string, string | number | boolean> = {}) {
  if (!ANALYTICS_ENABLED || typeof window === "undefined") return;
  const w = window as DataLayerWindow;
  if (GTM_ID) {
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event, ...params });
  } else {
    gtag("event", event, params);
  }
}

/**
 * Script exécuté dans <head> avant tout autre : initialise le dataLayer et pose les
 * valeurs par défaut du Consent Mode, en reprenant un choix déjà enregistré.
 */
export function consentBootstrapScript() {
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_KEY)})||'null');if(c&&c.v==='granted'&&Date.now()-c.t<${CONSENT_MAX_AGE_MS}){gtag('consent','update',{analytics_storage:'granted'});}}catch(e){}
gtag('set','ads_data_redaction',true);`;
}
