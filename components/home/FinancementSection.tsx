import Link from "next/link";
import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, SectionTitle } from "./ui";

// Chiffres repris de la version précédente du site (programme MOWAKABA, Maroc PME).
const STATS = [
  { value: "90 %", label: "de prise en charge pour une TPE", note: "plafond 40 000 MAD" },
  { value: "80 %", label: "de prise en charge pour une PME", note: "plafond 150 000 MAD" },
  { value: "1 an", label: "d'ancienneté minimum", note: "RC et situation fiscale à jour" },
];

export default function FinancementSection() {
  return (
    <section id="financement" className="scroll-mt-20 relative overflow-hidden" style={{ background: C.night, color: C.onNight }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-20 items-center">
        <Reveal>
          <Eyebrow tone="dark">Financement · programme MOWAKABA</Eyebrow>
          <SectionTitle>
            Votre projet est <span style={{ color: C.gold }}>probablement subventionnable.</span>
          </SectionTitle>
          <p className="mt-5 text-[17px] leading-relaxed max-w-xl" style={{ color: C.onNightMuted }}>
            Le programme MOWAKABA, piloté par Maroc PME, prend en charge une large part des projets de digitalisation : ERP, outils de gestion, plateformes web, facturation électronique. Le radar et l&apos;audit servent de base au dossier technique, que nous montons avec vous.
          </p>
          <Link
            href="/radar"
            className="mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold transition-colors"
            style={{ border: "1px solid rgba(239,191,4,0.5)", color: C.gold }}
          >
            Commencer par le radar →
          </Link>
        </Reveal>
        <div className="grid gap-4">
          {STATS.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08}>
              <div className="rounded-2xl p-6 flex items-center gap-6" style={{ background: C.night2, border: "1px solid rgba(245,243,238,0.07)" }}>
                <span className="text-[40px] sm:text-[46px] font-bold tracking-[-0.04em] leading-none tabular-nums shrink-0 min-w-[120px]" style={{ color: i < 2 ? C.gold : C.onNight }}>
                  {s.value}
                </span>
                <span>
                  <span className="block text-[16px] font-medium">{s.label}</span>
                  <span className="block text-[13.5px] mt-1" style={{ color: C.onNightMuted }}>
                    {s.note}
                  </span>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
