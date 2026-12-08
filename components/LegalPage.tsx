import SiteHeader from "@/components/home/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { C } from "@/lib/theme";

/** Gabarit de lecture des pages légales : fond ivoire, colonne étroite, titres hiérarchisés. */
export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main>
      <SiteHeader />
      <div style={{ background: C.night }} className="h-16 sm:h-[72px]" />
      <article style={{ background: C.ivory, color: C.ink }} className="px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-[34px] sm:text-[44px] font-bold tracking-[-0.035em] leading-tight">{title}</h1>
          <p className="mt-3 text-[14px]" style={{ color: C.muted }}>
            Dernière mise à jour : {updated}
          </p>
          <div className="mt-10 space-y-10 text-[15.5px] leading-relaxed [&_h2]:text-[21px] [&_h2]:font-bold [&_h2]:tracking-[-0.02em] [&_h2]:mb-3 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:underline [&_a]:underline-offset-2 [&_dt]:font-semibold [&_dd]:mb-2" style={{ color: "#2A2C31" }}>
            {children}
          </div>
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
