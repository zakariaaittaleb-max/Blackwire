import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, SectionTitle } from "./ui";

const STEPS = [
  {
    n: "01",
    title: "Évaluez",
    time: "5 minutes",
    text: "20 questions, chacune décrivant 5 situations concrètes. Vous choisissez celle qui vous ressemble : pas de jargon, pas de bonne réponse à deviner.",
  },
  {
    n: "02",
    title: "Visualisez",
    time: "Immédiat",
    text: "Votre radar sur 5 axes, un score sur 100, votre niveau de maturité, vos points forts et une feuille de route priorisée — à télécharger en PDF.",
  },
  {
    n: "03",
    title: "Échangez",
    time: "Sous 48 h",
    text: "Un consultant Blackwire vous rappelle pour lire le radar avec vous et définir le premier chantier, en visio ou en présentiel.",
  },
];

export default function MethodSection() {
  return (
    <section id="methode" className="scroll-mt-20" style={{ background: C.ivory, color: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <Reveal className="max-w-2xl">
          <Eyebrow>La méthode</Eyebrow>
          <SectionTitle>Du constat au plan d&apos;action, en trois étapes.</SectionTitle>
          <p className="mt-5 text-[17px] leading-relaxed" style={{ color: C.muted }}>
            Avant de parler outils, on mesure. Le radar donne une image objective de votre situation ; la conversation avec un consultant la transforme en décisions.
          </p>
        </Reveal>

        <ol className="mt-14 grid md:grid-cols-3 gap-5">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.08}>
              <li className="h-full rounded-2xl p-7 relative" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                <div className="flex items-center justify-between">
                  <span className="text-[44px] font-bold tracking-[-0.04em] leading-none tabular-nums" style={{ color: C.line }}>
                    {s.n}
                  </span>
                  <span className="text-[12px] font-semibold rounded-full px-3 py-1" style={{ background: "#FEF6E0", color: C.goldDeep }}>
                    {s.time}
                  </span>
                </div>
                <h3 className="mt-6 text-[22px] font-bold tracking-[-0.025em]">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed" style={{ color: C.muted }}>
                  {s.text}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
