import { Calculator } from "@/components/landing/Calculator";
import { Features } from "@/components/landing/Features";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Marquee } from "@/components/landing/Marquee";
import { Navbar } from "@/components/landing/Navbar";
import { OldWay } from "@/components/landing/OldWay";
import { getLanding } from "@/content/landing";
import { defaultLocale } from "@/lib/i18n";

export default function Home() {
  const copy = getLanding(defaultLocale);
  // TEMPORARY: sections not built yet render as placeholders.
  const built = new Set<string>(["how-it-works", "features", "calculator"]);
  const pending = copy.nav.links.filter((l) => !built.has(l.id));

  return (
    <>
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
        <HowItWorks content={copy.howItWorks} illustrative={copy.illustrative} />
        <Features content={copy.features} illustrative={copy.illustrative} />
        <Calculator content={copy.calculator} />

        {/* TEMPORARY: placeholders for sections still being built. */}
        {pending.map((link) => (
          <section
            key={link.id}
            id={link.id}
            aria-label={link.label}
            className="bg-grid mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center border-t border-navy/5 px-6"
          >
            <p className="label-caps text-navy/30">{link.label} · next step</p>
          </section>
        ))}
      </main>
    </>
  );
}
