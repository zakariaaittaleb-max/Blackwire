/**
 * Téléphone du formulaire radar : indicatif pays (avec drapeau) + numéro local.
 * Le résultat est un numéro international « +212612345678 », seul format transmis au serveur.
 */

export interface Country {
  iso: string;
  name: string;
  /** Indicatif sans le « + ». Vide pour « Autre pays » : l'indicatif est alors saisi avec le numéro. */
  dial: string;
  flag: string;
}

export const COUNTRIES: Country[] = [
  { iso: "MA", name: "Maroc", dial: "212", flag: "🇲🇦" },
  { iso: "FR", name: "France", dial: "33", flag: "🇫🇷" },
  { iso: "ES", name: "Espagne", dial: "34", flag: "🇪🇸" },
  { iso: "BE", name: "Belgique", dial: "32", flag: "🇧🇪" },
  { iso: "CH", name: "Suisse", dial: "41", flag: "🇨🇭" },
  { iso: "DE", name: "Allemagne", dial: "49", flag: "🇩🇪" },
  { iso: "IT", name: "Italie", dial: "39", flag: "🇮🇹" },
  { iso: "NL", name: "Pays-Bas", dial: "31", flag: "🇳🇱" },
  { iso: "GB", name: "Royaume-Uni", dial: "44", flag: "🇬🇧" },
  { iso: "DZ", name: "Algérie", dial: "213", flag: "🇩🇿" },
  { iso: "TN", name: "Tunisie", dial: "216", flag: "🇹🇳" },
  { iso: "SN", name: "Sénégal", dial: "221", flag: "🇸🇳" },
  { iso: "CI", name: "Côte d'Ivoire", dial: "225", flag: "🇨🇮" },
  { iso: "NG", name: "Nigeria", dial: "234", flag: "🇳🇬" },
  { iso: "GH", name: "Ghana", dial: "233", flag: "🇬🇭" },
  { iso: "US", name: "États-Unis", dial: "1", flag: "🇺🇸" },
  { iso: "CA", name: "Canada", dial: "1", flag: "🇨🇦" },
  { iso: "AE", name: "Émirats arabes unis", dial: "971", flag: "🇦🇪" },
  { iso: "SA", name: "Arabie saoudite", dial: "966", flag: "🇸🇦" },
  { iso: "OTHER", name: "Autre pays", dial: "", flag: "🌍" },
];

export const DEFAULT_COUNTRY_ISO = "MA";

/**
 * Compose le numéro international à partir de l'indicatif choisi et de la saisie.
 * - Saisie en « + » ou « 00 » : le numéro est pris tel quel, l'indicatif choisi est ignoré.
 * - Sinon : l'indicatif est ajouté et le 0 de début (préfixe national) retiré.
 * - Pays « Autre » : la saisie est rendue telle quelle, à valider.
 */
export function composePhone(dial: string, raw: string): string {
  const t = raw.trim();
  if (/^(\+|00)/.test(t)) return "+" + t.replace(/^\+|^00/, "").replace(/\D/g, "");
  if (dial === "") return t.replace(/[\s().-]/g, "");
  const digits = t.replace(/\D/g, "").replace(/^0/, "");
  return digits ? `+${dial}${digits}` : "";
}

export function countryByIso(iso: string): Country {
  return COUNTRIES.find((c) => c.iso === iso) ?? COUNTRIES[0];
}
