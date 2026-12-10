"use client";

import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import {
  useCallback,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { resetDemoDb } from "@/lib/demo/store";
import { isDemoMode } from "@/lib/env";
import { BreadcrumbProvider } from "./Breadcrumb";
import { MobileNav } from "./MobileNav";
import { Sidebar, SIDEBAR_WIDTH } from "./Sidebar";
import { TopBar } from "./TopBar";

const COLLAPSE_KEY = "axl-sidebar-collapsed";

/** localStorage can throw (private mode, blocked storage): then the choice just isn't kept. */
function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function useCollapsed(): [boolean, () => void] {
  // Fallback for when storage is unavailable, so the toggle still works this session.
  const [memory, setMemory] = useState<boolean | null>(null);
  const subscribe = useCallback((cb: () => void) => {
    window.addEventListener("storage", cb);
    return () => window.removeEventListener("storage", cb);
  }, []);
  const stored = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const collapsed = memory ?? stored;
  const toggle = useCallback(() => {
    const next = !collapsed;
    try {
      window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      setMemory(null);
      // `storage` only fires in other tabs: notify this one ourselves.
      window.dispatchEvent(new StorageEvent("storage", { key: COLLAPSE_KEY }));
    } catch {
      setMemory(next);
    }
  }, [collapsed]);
  return [collapsed, toggle];
}

function DemoBanner() {
  const { t } = useLocale();
  const client = useQueryClient();
  if (!isDemoMode) return null;
  return (
    <div className="flex items-center justify-center gap-3 bg-light px-4 py-1.5 text-center text-xs font-bold text-deep">
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      <span>{t.demo.banner}</span>
      <button
        type="button"
        onClick={() => {
          resetDemoDb();
          void client.invalidateQueries();
          toast(t.demo.resetDone);
        }}
        className="rounded-full px-2 py-0.5 underline decoration-deep/40 underline-offset-2 hover:bg-white"
      >
        {t.demo.reset}
      </button>
    </div>
  );
}

/** Dashboard frame: sidebar (or mobile sheet), demo banner, top bar, page content. */
export function AppShell({ children }: { children: ReactNode }) {
  const { t, dir, language } = useLocale();
  const [collapsed, toggleCollapsed] = useCollapsed();
  const [menuOpen, setMenuOpen] = useState(false);
  const width = collapsed ? SIDEBAR_WIDTH.collapsed : SIDEBAR_WIDTH.expanded;

  return (
    // `dir` here too, so the server HTML is already laid out right before <html dir> is set.
    <div
      dir={dir}
      lang={language}
      className="min-h-dvh bg-soft-white"
      style={{ "--sidebar-w": `${width}px` } as CSSProperties}
    >
      <a
        href="#app-main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-navy focus:shadow-lift"
      >
        {t.nav.skip}
      </a>

      <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} />
      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="transition-[padding] duration-300 ease-brand lg:ps-[var(--sidebar-w)]">
        <DemoBanner />
        <BreadcrumbProvider>
          <TopBar onOpenMenu={() => setMenuOpen(true)} />
          <main
            id="app-main"
            tabIndex={-1}
            className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            {children}
          </main>
        </BreadcrumbProvider>
      </div>
    </div>
  );
}
