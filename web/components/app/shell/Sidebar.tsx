"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark, Logo } from "@/components/brand/Logo";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { SpendBar } from "@/components/app/SpendBar";
import { useMonthlySpend } from "@/hooks/useSpend";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import { LanguageSwitch } from "./LanguageSwitch";
import { activeNavKey, NAV_ITEMS } from "./navItems";
import { ProfileChip } from "./ProfileChip";
import { SignOutButton } from "./SignOutButton";

export const SIDEBAR_WIDTH = { expanded: 264, collapsed: 84 } as const;

/** The nav links, shared by the desktop sidebar and the mobile sheet. */
export function NavList({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { data: viewer } = useViewer();
  const isAdmin = viewer?.profile.role === "admin";
  const active = activeNavKey(pathname);

  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => {
        const current = item.key === active;
        const Icon = item.icon;
        const label = t.nav[item.key];
        return (
          <li key={item.key}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              title={collapsed ? label : undefined}
              className={cn(
                "group relative flex h-11 items-center gap-3 rounded-[14px] text-sm font-bold transition",
                collapsed ? "justify-center px-0" : "px-3.5",
                current
                  ? "bg-deep text-white shadow-[0_10px_24px_-12px_rgba(8,127,209,0.9)]"
                  : "text-white/75 hover:bg-white/[0.07] hover:text-white",
              )}
            >
              {current ? (
                <span
                  aria-hidden
                  className="absolute inset-y-2.5 start-0 w-[3px] rounded-full bg-accent"
                />
              ) : null}
              <Icon
                className={cn("size-[18px] shrink-0", current ? "text-accent" : "")}
                aria-hidden
              />
              <span className={cn("truncate", collapsed && "sr-only")}>{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Profile, language and monthly spend: the bottom of the sidebar and of the mobile sheet. */
export function SidebarFooter({ collapsed = false }: { collapsed?: boolean }) {
  const { data: viewer } = useViewer();
  const { data: spend } = useMonthlySpend();
  return (
    <div className="flex flex-col gap-4">
      {!collapsed ? (
        <>
          {spend ? <SpendBar spentUsd={spend.spentUsd} budgetUsd={spend.budgetUsd} onDark /> : null}
          <LanguageSwitch onDark />
        </>
      ) : null}
      <ProfileChip viewer={viewer} collapsed={collapsed} />
      <SignOutButton collapsed={collapsed} />
    </div>
  );
}

/** Desktop sidebar (lg and up): navy, collapsible to icons, pinned to the start side. */
export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useLocale();
  return (
    <aside
      className="fixed inset-y-0 start-0 z-40 hidden flex-col bg-navy px-4 pb-5 pt-6 text-white transition-[width] duration-300 ease-brand lg:flex"
      style={{ width: collapsed ? SIDEBAR_WIDTH.collapsed : SIDEBAR_WIDTH.expanded }}
    >
      {/* Faint motion lines, the brand's background motif. */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
        preserveAspectRatio="none"
      >
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i}
            x1={`${40 + i * 12}%`}
            y1="100%"
            x2={`${90 + i * 12}%`}
            y2="55%"
            stroke="white"
            strokeWidth="1"
          />
        ))}
      </svg>

      <div
        className={cn(
          "relative flex items-center",
          collapsed ? "justify-center" : "justify-between ps-2",
        )}
      >
        <Link href="/app" aria-label="AXELERA" className="rounded-lg">
          {collapsed ? <LogoMark variant="dark" size={26} /> : <Logo variant="dark" size={24} />}
        </Link>
        {!collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label={t.nav.collapse}
            title={t.nav.collapse}
            className="grid size-9 place-items-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <PanelLeftClose className="size-[18px] rtl:-scale-x-100" aria-hidden />
          </button>
        ) : null}
      </div>

      {collapsed ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={t.nav.expand}
          title={t.nav.expand}
          className="relative mx-auto mt-4 grid size-9 place-items-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <PanelLeftOpen className="size-[18px] rtl:-scale-x-100" aria-hidden />
        </button>
      ) : null}

      <nav aria-label={t.nav.label} className="relative mt-8 flex-1 overflow-y-auto">
        <NavList collapsed={collapsed} />
      </nav>

      <div className="relative mt-6 border-t border-white/10 pt-5">
        <SidebarFooter collapsed={collapsed} />
      </div>
    </aside>
  );
}
