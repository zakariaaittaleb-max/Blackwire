import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { RadarCta, SecondaryLink } from "./ui";

export default function FinalCta() {
  return (
    <section className="relative overflow-hidden" style={{ background: C.night, color: C.onNight }}>
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(50% 70% at 50% 100%, rgba(239,191,4,0.14), transparent 70%)" }} />
      <Reveal className="relative max-w-3xl mx-auto px-5 sm:px-8 py-24 sm:py-32 text-center flex flex-col items-center">
        <h2 className="text-[34px] sm:text-[48px] font-bold tracking-[-0.04em] leading-[1.06] text-balance">
          Quatre minutes pour savoir <span style={{ color: C.gold }}>par où commencer.</span>
        </h2>
        <p className="mt-6 text-[17px] leading-relaxed max-w-xl" style={{ color: C.onNightMuted }}>
          Faites votre Radar Digital maintenant. Un consultant vous rappelle sous 48&nbsp;h pour en parler, en visio ou en présentiel.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <RadarCta size="lg" />
          <SecondaryLink href="/contact">Nous écrire</SecondaryLink>
        </div>
      </Reveal>
    </section>
  );
}
