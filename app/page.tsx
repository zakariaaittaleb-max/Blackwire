import { SpeedInsights } from "@vercel/speed-insights/next";
import SiteHeader from "@/components/home/SiteHeader";
import HeroRadar from "@/components/home/HeroRadar";
import ReferencesSection from "@/components/home/ReferencesSection";
import MethodSection from "@/components/home/MethodSection";
import AxesSection from "@/components/home/AxesSection";
import ResultsPreview from "@/components/home/ResultsPreview";
import AccompagnementSection from "@/components/home/AccompagnementSection";
import FinancementSection from "@/components/home/FinancementSection";
import FaqSection from "@/components/home/FaqSection";
import { FAQ } from "@/lib/content/faq";
import JsonLd from "@/components/JsonLd";
import { faqSchema, radarServiceSchema } from "@/lib/seo/schema";
import FinalCta from "@/components/home/FinalCta";
import SiteFooter from "@/components/SiteFooter";

/**
 * Accueil centré sur une seule proposition de valeur : le Radar Digital.
 * Rythme visuel : sections sombres pour les temps forts (radar, résultats, financement,
 * appel final), sections ivoire pour la lecture.
 */
export default function Home() {
  return (
    <main className="overflow-x-clip">
      <JsonLd data={[radarServiceSchema(), faqSchema(FAQ)]} />
      <SiteHeader />
      <HeroRadar />
      <ReferencesSection />
      <MethodSection />
      <AxesSection />
      <ResultsPreview />
      <AccompagnementSection />
      <FinancementSection />
      <FaqSection />
      <FinalCta />
      <SiteFooter />
      <SpeedInsights />
    </main>
  );
}
