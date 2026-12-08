/**
 * Palette Blackwire. Le noir et l'or restent la signature, mais le noir est réservé aux
 * moments forts (en-tête, radar, appel à l'action) ; les sections de lecture passent sur
 * un ivoire chaud, moins fatigant pour les yeux.
 */
export const C = {
  night: "#0B0C0E",
  night2: "#15161A",
  ivory: "#F7F5F0",
  paper: "#FFFFFF",
  ink: "#16171A",
  muted: "#5B5E66",
  line: "#E4E0D6",
  gold: "#EFBF04",
  /** Or assombri, pour du texte doré lisible sur fond clair (contraste AA). */
  goldDeep: "#8A6D00",
  onNight: "#F5F3EE",
  onNightMuted: "rgba(245,243,238,0.68)",
} as const;

export const ease = [0.16, 1, 0.3, 1] as const;
