import { Hero } from "@/components/landing/Hero";
import { Navbar } from "@/components/landing/Navbar";
import { getLanding } from "@/content/landing";
import { defaultLocale } from "@/lib/i18n";

export default function Home() {
  const copy = getLanding(defaultLocale);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-navy"
      >
        Skip to content
      </a>
      <Navbar content={copy.nav} />
      <main id="main">
        <Hero content={copy.hero} />

        {/*
          TEMPORARY (step 2 preview): empty anchors so the nav links and the
          hero scroll-tilt can be tried. Replaced section by section in step 3.
        */}
        {copy.nav.links.map((link) => (
          <section
            key={link.id}
            id={link.id}
            aria-label={link.label}
            className="bg-grid mx-auto flex min-h-[70vh] max-w-6xl items-center justify-center border-t border-navy/5 px-6"
          >
            <p className="label-caps text-navy/30">{link.label} · next step</p>
          </section>
        ))}
      </main>
    </>
  );
}
