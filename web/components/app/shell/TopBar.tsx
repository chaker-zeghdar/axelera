"use client";

import { ChevronRight, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { cn } from "@/lib/cn";
import { AlertsBell } from "./AlertsBell";
import { useCrumb } from "./Breadcrumb";
import { GlobalSearch } from "./GlobalSearch";
import { LanguageMenu } from "./LanguageMenu";
import { activeNavKey, NAV_ITEMS } from "./navItems";
import { ProfileMenu } from "./ProfileMenu";

const noop = () => () => {};
/** "⌘K" on Apple devices, "Ctrl K" elsewhere; null on the server (no hydration mismatch). */
function useShortcutHint(): string | null {
  return useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => null,
  );
}

/**
 * Sticky top bar. Wide screens (xl): title or breadcrumbs, search, wilaya, language,
 * alerts, profile. Below xl: menu, title, (language from md), alerts, profile, and a
 * second row with search and wilaya that hides while scrolling down.
 */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const { wilayaId, setWilayaId } = useWilaya();
  const crumb = useCrumb();
  const hint = useShortcutHint();
  const [scrolled, setScrolled] = useState(false);
  const [rowHidden, setRowHidden] = useState(false);
  const lastY = useRef(0);
  const lockUntil = useRef(0);

  const key = activeNavKey(pathname);
  const item = NAV_ITEMS.find((i) => i.key === key);
  const inner = item !== undefined && item.href !== "/app" && pathname.startsWith(`${item.href}/`);
  const section = t.nav[key];

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 4);
      const now = performance.now();
      // Showing or hiding the row changes the page height, which moves scrollY by itself:
      // ignore scroll movement while it animates, or the row would flicker back and forth.
      if (now >= lockUntil.current) {
        const hide = y < 80 ? false : Math.abs(y - lastY.current) > 6 ? y > lastY.current : null;
        if (hide !== null) {
          setRowHidden((was) => {
            if (was !== hide) lockUntil.current = now + 400;
            return hide;
          });
        }
      }
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ⌘K / Ctrl+K focuses the search field that is on screen.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setRowHidden(false);
      requestAnimationFrame(() => {
        const inputs = document.querySelectorAll<HTMLInputElement>("[data-global-search]");
        [...inputs].find((el) => el.offsetParent !== null)?.focus();
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      data-app-topbar
      className={cn(
        "sticky top-0 z-30 border-b border-navy/[0.07] transition-[background-color,box-shadow] duration-300",
        scrolled
          ? "bg-white/80 shadow-[0_10px_30px_-24px_rgba(16,27,115,0.5)] backdrop-blur-md"
          : "bg-white",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-2 px-4 sm:h-[72px] sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t.nav.openMenu}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-navy/10 bg-white text-navy lg:hidden"
        >
          <Menu className="size-[18px]" aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          {inner ? (
            <nav aria-label={t.topbar.breadcrumb}>
              <ol className="flex min-w-0 items-center gap-1.5">
                <li className="hidden shrink-0 items-center gap-1.5 sm:flex">
                  <Link
                    href={item.href}
                    className="rounded-md text-sm font-bold text-navy/60 transition hover:text-navy"
                  >
                    {section}
                  </Link>
                  <ChevronRight className="size-4 text-navy/35 rtl:-scale-x-100" aria-hidden />
                </li>
                <li className="min-w-0">
                  <h1
                    aria-current="page"
                    className="truncate text-lg font-bold text-navy sm:text-xl"
                  >
                    <bdi>{crumb ?? "…"}</bdi>
                  </h1>
                </li>
              </ol>
            </nav>
          ) : (
            <h1 className="truncate text-lg font-bold text-navy sm:text-xl">{section}</h1>
          )}
        </div>

        <GlobalSearch className="hidden w-[min(300px,24vw)] xl:block" shortcutHint={hint} />
        <WilayaSelect
          compact
          allowAll
          label={t.topbar.wilaya}
          value={wilayaId}
          onChange={setWilayaId}
          className="hidden w-[190px] shrink-0 xl:block"
        />
        <LanguageMenu className="hidden shrink-0 md:block" />
        <AlertsBell />
        <ProfileMenu />
      </div>

      {/* Second row below xl: search + wilaya, hidden while scrolling down. */}
      <div
        inert={rowHidden}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-brand xl:hidden",
          rowHidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        )}
      >
        <div className={cn("min-h-0", rowHidden ? "overflow-hidden" : "overflow-visible")}>
          <div className="mx-auto flex max-w-[1280px] items-center gap-2 px-4 pb-3 sm:gap-3 sm:px-6 lg:px-8">
            <GlobalSearch className="min-w-0 flex-1" />
            <WilayaSelect
              compact
              allowAll
              label={t.topbar.wilaya}
              value={wilayaId}
              onChange={setWilayaId}
              className="w-[150px] shrink-0 sm:w-[200px]"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
