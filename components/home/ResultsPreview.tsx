import RadarChart from "@/components/radar/RadarChart";
import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, RadarCta, SectionTitle } from "./ui";

const DELIVERABLES = [
  { title: "Un radar sur 5 axes", text: "Votre profil de maturité en un coup d'œil, pour voir où vous êtes en avance et où vous perdez du temps." },
  { title: "Un score sur 100 et un niveau", text: "Une mesure simple à partager en comité de direction, et à suivre dans le temps." },
  { title: "Une feuille de route priorisée", text: "Les 5 actions au meilleur rapport impact/effort pour votre secteur, avec un horizon de mise en œuvre." },
  { title: "Un rapport PDF", text: "Le détail critère par critère et la méthodologie, prêts à circuler en interne." },
];

const SAMPLE = [
  { label: "Stratégie", score: 62 },
  { label: "Infra", score: 38 },
  { label: "Data", score: 44 },
  { label: "Auto & IA", score: 31 },
  { label: "Compétences", score: 56 },
];

const ROADMAP = [
  { t: "Automatiser trois tâches répétitives", h: "0-3 mois" },
  { t: "Connecter les outils entre eux", h: "3-6 mois" },
  { t: "Rédiger une charte d'usage de l'IA", h: "0-3 mois" },
];

export default function ResultsPreview() {
  return (
    <section className="relative overflow-hidden" style={{ background: C.night, color: C.onNight }}>
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(45% 55% at 78% 50%, rgba(239,191,4,0.08), transparent 70%)" }} />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-[1fr_1.1fr] gap-12 lg:gap-16 items-center">
        <div>
          <Reveal>
            <Eyebrow tone="dark">Ce que vous obtenez</Eyebrow>
            <SectionTitle>Votre situation, cartographiée en chiffres.</SectionTitle>
          </Reveal>
          <ul className="mt-10 space-y-6">
            {DELIVERABLES.map((d, i) => (
              <Reveal key={d.title} delay={i * 0.06}>
                <li className="flex gap-4">
                  <span className="mt-1 w-6 h-6 rounded-full shrink-0 flex items-center justify-center" style={{ background: "rgba(239,191,4,0.14)" }}>
                    <svg className="w-3.5 h-3.5" fill="none" stroke={C.gold} strokeWidth={2.6} viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.015em]">{d.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed" style={{ color: C.onNightMuted }}>
                      {d.text}
                    </p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-10">
            <RadarCta>Obtenir mon radar</RadarCta>
          </Reveal>
        </div>

        {/* Aperçu d'un résultat type */}
        <Reveal delay={0.1}>
          <div className="rounded-3xl p-5 sm:p-7" style={{ background: C.night2, border: "1px solid rgba(245,243,238,0.08)", boxShadow: "0 40px 90px rgba(0,0,0,0.55)" }}>
            <div className="flex items-center justify-between">
              <p className="text-[12.5px]" style={{ color: C.onNightMuted }}>
                Exemple de résultat · Retail & e-commerce
              </p>
              <span className="text-[11px] font-semibold rounded-full px-2.5 py-1" style={{ background: "rgba(245,243,238,0.08)", color: C.onNightMuted }}>
                Aperçu
              </span>
            </div>
            <div className="mt-4 grid sm:grid-cols-[1.15fr_1fr] gap-4 items-center">
              <RadarChart data={SAMPLE} tone="dark" size={380} title="Exemple de radar" />
              <div>
                <p className="text-[64px] font-bold leading-none tracking-[-0.05em] tabular-nums" style={{ color: C.gold }}>
                  46<span className="text-[20px] font-normal" style={{ color: C.onNightMuted }}>/100</span>
                </p>
                <p className="mt-2 font-semibold">Niveau 3 · Défini</p>
                <div className="mt-3 grid grid-cols-5 gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className="h-1.5 rounded-full" style={{ background: n <= 3 ? C.gold : "rgba(245,243,238,0.12)" }} />
                  ))}
                </div>
                <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.onNightMuted }}>
                  Priorités
                </p>
                <ol className="mt-3 space-y-2.5">
                  {ROADMAP.map((r, i) => (
                    <li key={r.t} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
                      <span className="w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[11px] font-bold" style={{ background: C.gold, color: "#000" }}>
                        {i + 1}
                      </span>
                      <span>
                        {r.t}
                        <span className="block text-[11.5px] mt-0.5" style={{ color: C.onNightMuted }}>
                          {r.h}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
