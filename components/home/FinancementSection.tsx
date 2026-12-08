import Link from "next/link";
import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow } from "./ui";

const POINTS = [
  { title: "Formations éligibles", text: "Nos parcours « intelligence hybride », IA et données peuvent être pris en charge dans le cadre des GIAC et des Contrats Spéciaux de Formation (CSF)." },
  { title: "Dossier accompagné", text: "Nous préparons avec vous l'ingénierie de formation et les pièces du dossier de remboursement." },
  { title: "Conditions en vigueur", text: "L'éligibilité et le taux de prise en charge dépendent de votre situation et des règles du dispositif au moment de la demande." },
];

export default function FinancementSection() {
  return (
    <section id="financement" className="scroll-mt-20" style={{ background: C.night, color: C.onNight }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20 grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16 items-start">
        <Reveal>
          <Eyebrow tone="dark">Financement des formations</Eyebrow>
          <h2 className="mt-4 text-[30px] sm:text-[38px] font-bold tracking-[-0.035em] leading-[1.1] text-balance">
            Vos formations peuvent être <span style={{ color: C.gold }}>remboursées.</span>
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed" style={{ color: C.onNightMuted }}>
            Les entreprises qui cotisent à la taxe de formation professionnelle peuvent faire financer la montée en compétences de leurs équipes.
          </p>
          <Link href="/contact" className="mt-5 inline-flex items-center min-h-11 gap-2 text-[15px] font-semibold hover:underline underline-offset-4" style={{ color: C.gold }}>
            Vérifier mon éligibilité →
          </Link>
        </Reveal>
        <div className="grid sm:grid-cols-3 gap-4">
          {POINTS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06}>
              <div className="h-full rounded-2xl p-6" style={{ background: C.night2, border: "1px solid rgba(245,243,238,0.07)" }}>
                <h3 className="text-[16px] font-semibold">{p.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed" style={{ color: C.onNightMuted }}>
                  {p.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
