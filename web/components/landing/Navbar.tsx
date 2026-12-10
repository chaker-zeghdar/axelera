"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import { useLenis } from "lenis/react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import type { NavContent, SectionId } from "@/content/landing";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import { useScrollToSection } from "@/lib/useScrollToSection";
import { useHasSession } from "@/hooks/useHasSession";

const SCROLL_THRESHOLD = 40;

/** Sign in + Start free, or Open dashboard when a session exists. */
function AuthActions({
  content,
  signedIn,
  stacked = false,
}: {
  content: NavContent;
  signedIn: boolean | null;
  stacked?: boolean;
}) {
  if (signedIn) {
    return (
      <Button
        href="/app"
        variant="navy"
        size={stacked ? "lg" : "sm"}
        className={stacked ? "w-full" : "h-11"}
      >
        {content.openDashboard}
      </Button>
    );
  }
  return (
    <>
      {stacked ? (
        <Button href="/login" variant="soft" size="lg" className="w-full">
          {content.signIn}
        </Button>
      ) : (
        <a
          href="/login"
          className="rounded-full px-3.5 py-2 text-sm font-bold text-navy/80 transition-colors hover:text-navy"
        >
          {content.signIn}
        </a>
      )}
      <Button
        href="/signup"
        variant="navy"
        size={stacked ? "lg" : "sm"}
        className={stacked ? "w-full" : "h-11"}
      >
        {content.startFree}
      </Button>
    </>
  );
}

/** Tracks which section is in the middle band of the viewport. */
function useActiveSection(ids: SectionId[]): SectionId | null {
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as SectionId);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    elements.forEach((el) => observer.observe(el));

    const clearAtTop = () => {
      if (window.scrollY < 200) setActive(null);
    };
    window.addEventListener("scroll", clearAtTop, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", clearAtTop);
    };
  }, [ids]);

  return active;
}

export function Navbar({ content }: { content: NavContent }) {
  const reduce = useReducedMotionSafe();
  const lenis = useLenis();
  const scrollToSection = useScrollToSection();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(false);

  const signedIn = useHasSession();
  const ids = useMemo(() => content.links.map((l) => l.id), [content.links]);
  const active = useActiveSection(ids);

  useMotionValueEvent(scrollY, "change", (value) => {
    setScrolled(value > SCROLL_THRESHOLD);
  });

  // Mobile sheet: lock scroll, close on Escape, manage focus.
  useEffect(() => {
    if (open) {
      lenis?.stop();
      document.documentElement.style.overflow = "hidden";
      firstLinkRef.current?.focus();
      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape") setOpen(false);
      };
      window.addEventListener("keydown", onKey);
      wasOpen.current = true;
      return () => window.removeEventListener("keydown", onKey);
    }
    lenis?.start();
    document.documentElement.style.overflow = "";
    if (wasOpen.current) {
      toggleRef.current?.focus();
      wasOpen.current = false;
    }
  }, [open, lenis]);

  // Close the sheet if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handleNav = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, id: string) => {
      event.preventDefault();
      setOpen(false);
      // Let the sheet release the scroll lock before scrolling.
      requestAnimationFrame(() => scrollToSection(id));
    },
    [scrollToSection],
  );

  const handleHome = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setOpen(false);
    if (lenis) lenis.scrollTo(0, { duration: 1.2 });
    else window.scrollTo({ top: 0 });
    history.replaceState(null, "", window.location.pathname);
  };

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 md:top-5">
      <motion.div
        className="relative mx-auto max-w-5xl"
        initial={reduce ? false : { opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0, scale: scrolled ? 0.97 : 1 }}
        transition={{ duration: 0.5, ease: easeBrand }}
      >
        {/* Shadow layer fades in after scrolling (opacity only, no layout work). */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 rounded-full shadow-[0_18px_44px_-18px_rgba(16,27,115,.45)] transition-opacity duration-500",
            scrolled ? "opacity-100" : "opacity-0",
          )}
        />
        <nav
          aria-label={content.primaryNavLabel}
          className={cn(
            "glass relative flex h-14 items-center justify-between rounded-full ps-5 pe-2 md:h-16 md:ps-6",
            "transition-colors duration-500",
            scrolled && "bg-white/85",
          )}
        >
          <a
            href="#top"
            onClick={handleHome}
            className="rounded-full"
            aria-label={content.homeLabel}
          >
            <Logo size={24} />
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {content.links.map((link) => {
              const isActive = active === link.id;
              return (
                <li key={link.id} className="relative">
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => handleNav(e, link.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "relative block rounded-full px-3.5 py-2 text-sm font-bold transition-colors duration-300",
                      isActive ? "text-deep" : "text-navy/75 hover:text-navy",
                    )}
                  >
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        aria-hidden="true"
                        className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-primary"
                        transition={{ duration: 0.45, ease: easeBrand }}
                      />
                    )}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1 md:inline-flex">
              <AuthActions content={content} signedIn={signedIn} />
            </span>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? content.closeMenu : content.openMenu}
              className="inline-flex size-10 items-center justify-center rounded-full bg-light text-navy transition-colors hover:bg-white lg:hidden"
            >
              {open ? (
                <X className="size-5" aria-hidden />
              ) : (
                <Menu className="size-5" aria-hidden />
              )}
            </button>
          </div>
        </nav>
      </motion.div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="backdrop"
              aria-hidden="true"
              className="fixed inset-0 -z-10 bg-navy/30 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              key="sheet"
              id="mobile-menu"
              className="mx-auto mt-3 max-w-5xl rounded-card bg-white p-3 shadow-lift lg:hidden"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(6px)" }}
              transition={{ duration: 0.4, ease: easeBrand }}
            >
              <ul className="flex flex-col">
                {content.links.map((link, i) => (
                  <li key={link.id}>
                    <a
                      ref={i === 0 ? firstLinkRef : undefined}
                      href={`#${link.id}`}
                      onClick={(e) => handleNav(e, link.id)}
                      className={cn(
                        "flex items-center justify-between rounded-tile px-4 py-3.5 text-lg font-bold transition-colors",
                        active === link.id ? "bg-light text-deep" : "text-navy hover:bg-soft-white",
                      )}
                    >
                      {link.label}
                      <span aria-hidden="true" className="text-sm text-navy/40">
                        0{i + 1}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex flex-col gap-2">
                <AuthActions content={content} signedIn={signedIn} stacked />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
