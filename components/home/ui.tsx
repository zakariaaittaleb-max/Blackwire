import Link from "next/link";
import { C } from "@/lib/theme";

export function Eyebrow({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "dark" }) {
  return (
    <p className="text-[12.5px] font-semibold uppercase tracking-[0.16em]" style={{ color: tone === "dark" ? C.gold : C.goldDeep }}>
      {children}
    </p>
  );
}

export function SectionTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`mt-4 text-[32px] sm:text-[42px] lg:text-[48px] font-bold tracking-[-0.035em] leading-[1.08] text-balance ${className}`}>{children}</h2>;
}

const Arrow = () => (
  <svg className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2} aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Appel à l'action principal : toujours vers le radar, toujours en or. */
export function RadarCta({ children = "Lancer mon Radar Digital", size = "md" }: { children?: React.ReactNode; size?: "md" | "lg" }) {
  return (
    <Link
      href="/radar"
      className={`group inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-all duration-200 hover:brightness-105 active:scale-[0.98] ${size === "lg" ? "text-[16px] px-8 py-4" : "text-[15px] px-7 py-3.5"}`}
      style={{ background: C.gold, color: "#000", boxShadow: "0 0 30px rgba(239,191,4,0.25)" }}
    >
      {children}
      <Arrow />
    </Link>
  );
}

export function SecondaryLink({ href, children, tone = "dark" }: { href: string; children: React.ReactNode; tone?: "light" | "dark" }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 text-[15px] font-medium px-5 py-3.5 rounded-full transition-colors"
      style={{ color: tone === "dark" ? C.onNight : C.ink, border: `1px solid ${tone === "dark" ? "rgba(245,243,238,0.18)" : C.line}` }}
    >
      {children}
    </Link>
  );
}
