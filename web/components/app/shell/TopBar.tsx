"use client";

import { Menu, Search, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { AlertsBell } from "./AlertsBell";
import { GlobalSearch } from "./GlobalSearch";
import { activeNavKey } from "./navItems";

/**
 * Page title, product search, the global wilaya selector and the alerts bell.
 * On phones the title wraps to its own row under the controls (same <h1>, `order-last`).
 */
export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const { wilayaId, setWilayaId } = useWilaya();
  const [searchOpen, setSearchOpen] = useState(false);
  const title = t.nav[activeNavKey(pathname)];

  return (
    <header
      data-app-topbar
      className="sticky top-0 z-30 border-b border-navy/[0.06] bg-soft-white/85 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:h-[72px] sm:flex-nowrap sm:px-6 sm:py-0 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t.nav.openMenu}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-navy/10 bg-white text-navy lg:hidden"
        >
          <Menu className="size-[18px]" aria-hidden />
        </button>

        <h1 className="order-last w-full truncate text-nowrap text-lg font-bold text-navy sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 sm:text-xl">
          {title}
        </h1>

        <span aria-hidden className="flex-1 sm:hidden" />

        <GlobalSearch className="hidden w-[min(320px,26vw)] md:block" />

        <button
          type="button"
          onClick={() => setSearchOpen((o) => !o)}
          aria-label={searchOpen ? t.common.close : t.topbar.openSearch}
          aria-expanded={searchOpen}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-navy/10 bg-white text-navy md:hidden"
        >
          {searchOpen ? (
            <X className="size-[18px]" aria-hidden />
          ) : (
            <Search className="size-[18px]" aria-hidden />
          )}
        </button>

        <WilayaSelect
          compact
          allowAll
          label={t.topbar.wilaya}
          value={wilayaId}
          onChange={setWilayaId}
          className="w-[150px] shrink-0 sm:w-[190px]"
        />

        <AlertsBell />
      </div>

      {searchOpen ? (
        <div className="border-t border-navy/[0.06] px-4 py-3 md:hidden">
          <GlobalSearch autoFocus />
        </div>
      ) : null}
    </header>
  );
}
