import { C } from "@/lib/theme";
import Reveal from "./Reveal";
import { Eyebrow, SectionTitle } from "./ui";
import { FAQ } from "@/lib/content/faq";

export default function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-20" style={{ background: C.ivory, color: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-16">
        <Reveal>
          <Eyebrow>Questions fréquentes</Eyebrow>
          <SectionTitle>Avant de commencer.</SectionTitle>
          <p className="mt-5 text-[16px] leading-relaxed" style={{ color: C.muted }}>
            Une autre question ?{" "}
            <a href="/contact" className="font-medium underline underline-offset-4" style={{ color: C.ink }}>
              Écrivez-nous
            </a>
            .
          </p>
        </Reveal>
        <Reveal delay={0.06}>
          <div className="rounded-2xl" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
            {FAQ.map((item, i) => (
              <details key={item.q} className="group px-6 sm:px-7" style={{ borderTop: i ? `1px solid ${C.line}` : undefined }}>
                <summary className="list-none cursor-pointer py-5 flex items-center justify-between gap-6 text-[16px] sm:text-[17px] font-semibold tracking-[-0.01em]">
                  {item.q}
                  <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[18px] leading-none transition-transform duration-200 group-open:rotate-45" style={{ background: C.ivory }} aria-hidden>
                    +
                  </span>
                </summary>
                <p className="pb-6 -mt-1 text-[15px] leading-relaxed pr-8" style={{ color: C.muted }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
