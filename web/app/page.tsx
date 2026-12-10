import { Audience } from "@/components/landing/Audience";
import { Calculator } from "@/components/landing/Calculator";
import { Comparison } from "@/components/landing/Comparison";
import { EarlyAccess } from "@/components/landing/EarlyAccess";
import { Faq } from "@/components/landing/Faq";
import { Features } from "@/components/landing/Features";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Languages } from "@/components/landing/Languages";
import { Marquee } from "@/components/landing/Marquee";
import { Navbar } from "@/components/landing/Navbar";
import { OldWay } from "@/components/landing/OldWay";
import { Pricing } from "@/components/landing/Pricing";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { getLanding } from "@/content/landing";
import { defaultLocale } from "@/lib/i18n";

export default function Home() {
  const copy = getLanding(defaultLocale);
  const illustrative = copy.illustrative;

  return (
    <SmoothScroll>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-navy"
      >
        {copy.skipLink}
      </a>

      <Navbar content={copy.nav} />

      <main id="main">
        <Hero content={copy.hero} />

        <Marquee content={copy.marquee} />

        <OldWay content={copy.oldWay} />

        <HowItWorks content={copy.howItWorks} illustrative={illustrative} />

        <Features content={copy.features} illustrative={illustrative} />

        <Calculator content={copy.calculator} />

        <Languages content={copy.languages} illustrative={illustrative} />

        <Comparison content={copy.comparison} />

        <Pricing locale={defaultLocale} />

        <Audience content={copy.audience} />

        <EarlyAccess content={copy.earlyAccess} />

        <Faq content={copy.faq} />

        <FinalCta content={copy.finalCta} />
      </main>

      <Footer content={copy.footer} />
    </SmoothScroll>
  );
}
