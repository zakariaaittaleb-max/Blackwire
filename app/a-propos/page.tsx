import type { Metadata } from "next";
import SiteHeader from "@/components/home/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import { RadarCta } from "@/components/home/ui";
import { company, team } from "@/config/company";
import { breadcrumbSchema, teamSchema } from "@/lib/seo/schema";
import { C } from "@/lib/theme";

export const metadata: Metadata = {
  title: { absolute: "À propos de Blackwire : cabinet de conseil digital au Maroc" },
  description: "Blackwire est un cabinet de conseil en transformation digitale basé à Casablanca : qui nous sommes, comment nous travaillons et comment nous contacter.",
  alternates: { canonical: "/a-propos" },
};

export default function AboutPage() {
  return (
    <main>
      <JsonLd data={[...teamSchema(), breadcrumbSchema([{ name: "Accueil", path: "" }, { name: "À propos", path: "/a-propos" }])]} />
      <SiteHeader />
      <div style={{ background: C.night }} className="h-16 sm:h-[72px]" />
      <article style={{ background: C.ivory, color: C.ink }} className="px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-[34px] sm:text-[44px] font-bold tracking-[-0.035em] leading-tight">À propos de {company.name}</h1>
          <p className="mt-6 text-[17px] leading-relaxed">
            {company.name} est un cabinet de conseil en transformation digitale basé à Casablanca. Il intervient {company.presence.summary}, en visio ou en présentiel, avec un point d&apos;entrée : le Radar Digital, un diagnostic gratuit de maturité digitale et IA.
          </p>
          <h2 className="mt-10 text-[24px] font-bold tracking-[-0.02em]">L&apos;équipe</h2>
          <ul className="mt-4 space-y-4">
            {team.map((m) => (
              <li key={m.name} className="rounded-2xl p-6" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                <p className="text-[19px] font-semibold">{m.name}</p>
                <p style={{ color: C.muted }}>{m.role}, {company.name}</p>
                <p className="mt-3 text-[15px]">
                  <a className="underline underline-offset-2" href={m.linkedin} target="_blank" rel="noopener noreferrer me">LinkedIn</a>
                  {" · "}
                  <a className="underline underline-offset-2" href={m.website} target="_blank" rel="noopener noreferrer me">Site personnel</a>
                </p>
              </li>
            ))}
          </ul>
          <h2 className="mt-10 text-[24px] font-bold tracking-[-0.02em]">Nous contacter</h2>
          <p className="mt-3 text-[15.5px] leading-relaxed">
            E-mail : <a className="underline" href={`mailto:${company.email}`}>{company.email}</a> · Téléphone et WhatsApp : {company.phone.display} · {company.legal.city}.
          </p>
          <div className="mt-10"><RadarCta /></div>
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
