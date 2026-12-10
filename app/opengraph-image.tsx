import { ImageResponse } from "next/og";

export const alt = "Blackwire, Radar Digital : mesurez votre maturité digitale et IA en 5 minutes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Image de partage (réseaux sociaux, WhatsApp, LinkedIn), reprise par toutes les pages. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0B0C0E",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, letterSpacing: 6, color: "#EFBF04" }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#EFBF04" }} />
          BLACKWIRE
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Radar Digital</div>
          <div style={{ fontSize: 40, lineHeight: 1.25, color: "rgba(255,255,255,0.8)", maxWidth: 950 }}>
            Mesurez la maturité digitale et IA de votre organisation en 5 minutes.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "rgba(255,255,255,0.6)" }}>
          5 axes · score sur 100 · feuille de route · rappel sous 48 h · partout au Maroc
        </div>
      </div>
    ),
    size,
  );
}
