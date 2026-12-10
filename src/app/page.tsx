import { MarketingNav } from "@/components/marketing/marketing-nav";
import {
  FaqSection,
  FeaturesSection,
  FinalCta,
  GenreStrip,
  Hero,
  HowItWorksSection,
  MarketingFooter,
  PricingSection,
  ProblemSection,
} from "@/components/marketing/sections";

export default function LandingPage() {
  return (
    <>
      <MarketingNav />
      <main className="flex-1">
        <Hero />
        <GenreStrip />
        <ProblemSection />
        <FeaturesSection />
        <HowItWorksSection />
        <PricingSection />
        <FaqSection />
        <FinalCta />
      </main>
      <MarketingFooter />
    </>
  );
}
