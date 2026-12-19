import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/home/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import { GUIDES } from "@/lib/content/guides";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { C } from "@/lib/theme";

export const metadata: Metadata = {
  title: { absolute: "Guides : digital, IA et financement au Maroc" },
  description: "Des réponses claires aux questions des dirigeants marocains : mesurer sa maturité digitale, financer une formation IA avec les GIAC et les CSF.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <main>
      <JsonLd data={breadcrumbSchema([{ name: "Accueil", path: "" }, { name: "Guides", path: "/guides" }])} />
      <SiteHeader />
      <div style={{ background: C.night }} className="h-16 sm:h-[72px]" />
      <section style={{ background: C.ivory, color: C.ink }} className="px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-[34px] sm:text-[44px] font-bold tracking-[-0.035em] leading-tight">Guides</h1>
          <p className="mt-4 text-[17px] leading-relaxed" style={{ color: C.muted }}>
            Des réponses directes aux questions que se posent les dirigeants sur le digital et l&apos;IA au Maroc.
          </p>
          <ul className="mt-10 space-y-5">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link href={`/guides/${g.slug}`} className="block rounded-2xl p-6 transition-shadow hover:shadow-md" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
                  <h2 className="text-[21px] font-bold tracking-[-0.02em]">{g.title}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed" style={{ color: C.muted }}>{g.description}</p>
                  <p className="mt-3 text-[13px]" style={{ color: C.goldDeep }}>Mis à jour le {new Date(g.updated).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
