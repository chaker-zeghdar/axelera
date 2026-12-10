import { Suspense, type ReactNode } from "react";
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
import { getLanding } from "@/content/landing";
import { defaultLocale } from "@/lib/i18n";

/**
 * Each section is its own Suspense boundary. Nothing here suspends (the page is fully
 * prerendered); the boundaries let React hydrate section by section and yield to the
 * browser in between, instead of hydrating the whole page in one long task.
 */
function Section({ children }: { children: ReactNode }) {
  return <Suspense>{children}</Suspense>;
}

export default function Home() {
  const copy = getLanding(defaultLocale);
  const illustrative = copy.illustrative;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-navy"
      >
        {copy.skipLink}
      </a>
      <Section>
        <Navbar content={copy.nav} />
      </Section>
      <main id="main">
        <Section>
          <Hero content={copy.hero} />
        </Section>
        <Section>
          <Marquee content={copy.marquee} />
        </Section>
        <Section>
          <OldWay content={copy.oldWay} />
        </Section>
        <Section>
          <HowItWorks content={copy.howItWorks} illustrative={illustrative} />
        </Section>
        <Section>
          <Features content={copy.features} illustrative={illustrative} />
        </Section>
        <Section>
          <Calculator content={copy.calculator} />
        </Section>
        <Section>
          <Languages content={copy.languages} illustrative={illustrative} />
        </Section>
        <Section>
          <Comparison content={copy.comparison} />
        </Section>
        <Section>
          <Audience content={copy.audience} />
        </Section>
        <Section>
          <EarlyAccess content={copy.earlyAccess} />
        </Section>
        <Section>
          <Faq content={copy.faq} />
        </Section>
        <Section>
          <FinalCta content={copy.finalCta} />
        </Section>
      </main>
      <Section>
        <Footer content={copy.footer} />
      </Section>
    </>
  );
}
