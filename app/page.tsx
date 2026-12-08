import dynamic from "next/dynamic";
import HeroReveal from "@/components/HeroReveal";
import { SpeedInsights } from '@vercel/speed-insights/next';

const PerspectivesSection = dynamic(() => import("@/components/PerspectivesSection"));

const MissionsSection = dynamic(() => import("@/components/MissionsSection"));
const ExpertisesSection = dynamic(() => import("@/components/ExpertisesSection"));
const FinancementSection = dynamic(() => import("@/components/FinancementSection"));
const FAQSection = dynamic(() => import("@/components/FAQSection"));
const CTASection = dynamic(() => import("@/components/CTASection"));
const SiteFooter = dynamic(() => import("@/components/SiteFooter"));

export default function Home() {
  return (
    <main className="bg-[#000000] text-white overflow-x-clip">
      <HeroReveal />
      <SpeedInsights />
      <PerspectivesSection />
      <MissionsSection />
      <ExpertisesSection />
      <FinancementSection />
      <FAQSection />
      <CTASection />
      <SiteFooter />
    </main>
  );
}
