import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/home/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import { RadarCta } from "@/components/home/ui";
import { GUIDES, guideBySlug } from "@/lib/content/guides";
import { articleSchema, breadcrumbSchema, faqSchema } from "@/lib/seo/schema";
import { C } from "@/lib/theme";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  if (!guide) return {};
  return {
    title: { absolute: guide.metaTitle },
    description: guide.description,
    alternates: { canonical: `/guides/${guide.slug}` },
    openGraph: { type: "article", title: guide.metaTitle, images: ["/opengraph-image"], description: guide.description, publishedTime: guide.published, modifiedTime: guide.updated },
  };
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();

  return (
    <main>
      <JsonLd
        data={[
          articleSchema(guide),
          faqSchema(guide.faq),
          breadcrumbSchema([{ name: "Accueil", path: "" }, { name: "Guides", path: "/guides" }, { name: guide.title, path: `/guides/${guide.slug}` }]),
        ]}
      />
      <SiteHeader />
      <div style={{ background: C.night }} className="h-16 sm:h-[72px]" />
      <article style={{ background: C.ivory, color: C.ink }} className="px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-3xl mx-auto">
          <nav aria-label="Fil d'Ariane" className="text-[13px]" style={{ color: C.muted }}>
            <Link href="/" className="hover:underline">Accueil</Link> / <Link href="/guides" className="hover:underline">Guides</Link>
          </nav>
          <h1 className="mt-4 text-[32px] sm:text-[42px] font-bold tracking-[-0.035em] leading-tight text-balance">{guide.title}</h1>
          <p className="mt-3 text-[14px]" style={{ color: C.muted }}>
            Par Blackwire · Publié le {fmt(guide.published)} · Mis à jour le {fmt(guide.updated)}
          </p>

          <p className="mt-8 rounded-2xl p-6 text-[17px] leading-relaxed font-medium" style={{ background: C.paper, border: `1px solid ${C.line}` }}>
            {guide.answer}
          </p>

          <div className="mt-10 space-y-10 text-[15.5px] leading-relaxed [&_h2]:text-[24px] [&_h2]:font-bold [&_h2]:tracking-[-0.02em] [&_h2]:mb-3 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-2" style={{ color: "#2A2C31" }}>
            {guide.sections.map((s) => {
              const List = s.ordered ? "ol" : "ul";
              return (
                <section key={s.heading}>
                  <h2>{s.heading}</h2>
                  {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
                  {s.items && (
                    <List className="mt-3">
                      {s.items.map((it) => (
                        <li key={it.title ?? it.text}>
                          {it.title && <strong>{it.title} : </strong>}
                          {it.text}
                        </li>
                      ))}
                    </List>
                  )}
                </section>
              );
            })}

            <section>
              <h2>Questions fréquentes</h2>
              <dl className="space-y-5">
                {guide.faq.map((f) => (
                  <div key={f.q}>
                    <dt className="font-semibold">{f.q}</dt>
                    <dd className="mt-1">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <div className="mt-12 rounded-2xl p-8 text-center" style={{ background: C.night, color: C.onNight }}>
            <p className="text-[20px] font-bold tracking-[-0.02em]">Mesurez votre maturité digitale en 5 minutes</p>
            <p className="mt-2 text-[15px]" style={{ color: C.onNightMuted }}>Gratuit, sans engagement, avec rappel d&apos;un consultant sous 48 h.</p>
            <div className="mt-5"><RadarCta /></div>
          </div>
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
