import { AXES, QUESTIONS, REFERENCES } from "@/lib/radar/framework";
import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, RadarCta, SectionTitle } from "./ui";

const ICONS: Record<string, React.ReactNode> = {
  digitalisation: <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16v10H4zM9 20h6M12 16v4" />,
  data: <path strokeLinecap="round" strokeLinejoin="round" d="M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />,
  ia: <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3M12 18v3M3 12h3M18 12h3M7 7h10v10H7zM10 10h4v4h-4z" />,
  infrastructure: <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16v5H4zM4 14h16v5H4zM8 7.5h.01M8 16.5h.01M12 10v4" />,
  competences: <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 10a3 3 0 100-6 3 3 0 000 6zM21 19v-1a4 4 0 00-3-3.9M16 4.1a3 3 0 010 5.8" />,
};

const refName = (id: string) => REFERENCES.find((r) => r.id === id)!.name.replace(/ \(.*\)|, .*/, "");

export default function AxesSection() {
  return (
    <section id="axes" className="scroll-mt-20" style={{ background: C.paper, color: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="grid lg:grid-cols-[1fr_1.15fr] gap-10 items-end">
          <Reveal>
            <Eyebrow>Ce que mesure le radar</Eyebrow>
            <SectionTitle>{AXES.length} axes, {QUESTIONS.length} critères, des référentiels reconnus.</SectionTitle>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="text-[17px] leading-relaxed" style={{ color: C.muted }}>
              Chaque critère est évalué sur l&apos;échelle de maturité à 5 niveaux du CMMI (Initial, Géré, Défini, Mesuré, Optimisé) et rattaché à un référentiel européen, international ou national (ISO/IEC, Commission européenne, Eurostat, DGSSI). Le score global est pondéré selon votre secteur.
            </p>
          </Reveal>
        </div>

        <div className="mt-10 sm:mt-14 grid sm:grid-cols-2 gap-4 sm:gap-5">
          {AXES.map((axis, i) => {
            const criteria = QUESTIONS.filter((q) => q.axis === axis.id).map((q) => q.criterion);
            return (
              <Reveal key={axis.id} delay={(i % 2) * 0.08} className={i === AXES.length - 1 && AXES.length % 2 === 1 ? "sm:col-span-2" : undefined}>
                <article className="h-full rounded-2xl p-5 sm:p-8 transition-shadow hover:shadow-[0_18px_50px_rgba(22,23,26,0.08)]" style={{ background: C.ivory, border: `1px solid ${C.line}` }}>
                  <div className="flex items-center gap-4">
                    <span className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: C.night, color: C.gold }}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24" aria-hidden>
                        {ICONS[axis.id]}
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[13px] font-semibold tabular-nums" style={{ color: C.goldDeep }}>
                        Axe 0{i + 1}
                      </span>
                      <h3 className="text-[19px] sm:text-[22px] font-bold tracking-[-0.025em] leading-tight">{axis.name}</h3>
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed" style={{ color: C.muted }}>
                    {axis.description}
                  </p>
                  <ul className="mt-4 sm:mt-5 flex flex-wrap gap-1.5 sm:gap-2">
                    {criteria.map((c) => (
                      <li key={c} className="text-[13px] rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                        {c}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 sm:mt-5 text-[12.5px]" style={{ color: "#7A7D85" }}>
                    Référentiel : {axis.references.map(refName).join(" · ")}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-12 flex justify-center">
          <RadarCta>Évaluer mon organisation</RadarCta>
        </Reveal>
      </div>
    </section>
  );
}
