"use client";

import { PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FocusEvent, type MouseEvent } from "react";
import { LogoMark, Logo } from "@/components/brand/Logo";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import { activeNavKey, NAV_GROUPS, NAV_ITEMS } from "./navItems";

export const SIDEBAR_WIDTH = { expanded: 264, collapsed: 72 } as const;

interface Tip {
  label: string;
  /** Vertical centre of the hovered item, in viewport px. */
  y: number;
}

/** Tooltip for the collapsed sidebar. Fixed-positioned so the sidebar's scroll box can't clip it. */
function CollapsedTip({ tip }: { tip: Tip | null }) {
  if (!tip) return null;
  return (
    <span
      aria-hidden
      className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-navy px-2.5 py-1.5 text-xs font-bold text-white shadow-lift ring-1 ring-white/10"
      style={{ top: tip.y, insetInlineStart: SIDEBAR_WIDTH.collapsed + 8 }}
    >
      {tip.label}
    </span>
  );
}

/** Shows the tooltip on hover and keyboard focus (collapsed mode only). */
function useTips(collapsed: boolean) {
  const [tip, setTip] = useState<Tip | null>(null);
  const show = (label: string) => (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    if (!collapsed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTip({ label, y: rect.top + rect.height / 2 });
  };
  const hide = () => setTip(null);
  return { tip: collapsed ? tip : null, show, hide };
}

/** The grouped nav links, shared by the desktop sidebar and the mobile sheet. */
export function NavList({
  collapsed = false,
  onNavigate,
  onTip,
  onTipEnd,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  onTip?: (label: string) => (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => void;
  onTipEnd?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { data: viewer } = useViewer();
  const isAdmin = viewer?.profile.role === "admin";
  const active = activeNavKey(pathname);
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="flex flex-col gap-5">
      {NAV_GROUPS.map((group, g) => {
        const groupItems = items.filter((item) => item.group === group);
        if (groupItems.length === 0) return null;
        const labelId = `nav-group-${group}`;
        return (
          <div key={group} role="group" aria-labelledby={labelId}>
            {collapsed ? (
              <>
                <span id={labelId} className="sr-only">
                  {t.nav.groups[group]}
                </span>
                {g > 0 ? (
                  <span aria-hidden className="mx-auto mb-3 block h-px w-8 bg-white/15" />
                ) : null}
              </>
            ) : (
              <p
                id={labelId}
                className="mb-2 px-3.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/55 rtl:text-[13px] rtl:tracking-normal rtl:text-white/75"
              >
                {t.nav.groups[group]}
              </p>
            )}
            <ul className="flex flex-col gap-1">
              {groupItems.map((item) => {
                const current = item.key === active;
                const Icon = item.icon;
                const label = t.nav[item.key];
                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={current ? "page" : undefined}
                      onMouseEnter={onTip?.(label)}
                      onFocus={onTip?.(label)}
                      onMouseLeave={onTipEnd}
                      onBlur={onTipEnd}
                      className={cn(
                        "group relative flex h-11 items-center gap-3 rounded-[14px] text-sm font-bold transition",
                        collapsed ? "mx-auto w-11 justify-center px-0" : "px-3.5",
                        current
                          ? "bg-deep text-white shadow-[0_10px_24px_-12px_rgba(8,127,209,0.9)]"
                          : "text-white/75 hover:bg-white/[0.07] hover:text-white",
                      )}
                    >
                      {current ? (
                        <span
                          aria-hidden
                          className="absolute inset-y-2.5 start-0 w-[3px] rounded-full bg-white"
                        />
                      ) : null}
                      <Icon className="size-5 shrink-0" aria-hidden />
                      <span className={cn("truncate", collapsed && "sr-only")}>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** The only thing at the bottom of the sidebar: a one-line beta note linking to pricing. */
export function BetaCard({
  collapsed = false,
  onTip,
  onTipEnd,
}: {
  collapsed?: boolean;
  onTip?: (label: string) => (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => void;
  onTipEnd?: () => void;
}) {
  const { t } = useLocale();
  const b = t.nav.beta;
  if (collapsed) {
    return (
      <Link
        href="/#pricing"
        aria-label={`${b.text} ${b.link}`}
        onMouseEnter={onTip?.(b.text)}
        onFocus={onTip?.(b.text)}
        onMouseLeave={onTipEnd}
        onBlur={onTipEnd}
        className="mx-auto grid size-11 place-items-center rounded-[14px] bg-white/[0.07] text-accent transition hover:bg-white/[0.12]"
      >
        <Sparkles className="size-5" aria-hidden />
      </Link>
    );
  }
  return (
    <div className="rounded-[18px] bg-white/[0.07] p-3.5 ring-1 ring-white/10">
      <p className="flex items-start gap-2 text-[13px] leading-snug text-white/85">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        <span>{b.text}</span>
      </p>
      <Link
        href="/#pricing"
        className="mt-2 inline-flex rounded-md ps-6 text-[13px] font-bold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
      >
        {b.link}
      </Link>
    </div>
  );
}

/**
 * Desktop sidebar (lg and up), navy and full height. The whole sidebar scrolls when the
 * window is short (thin navy scrollbar); the nav never gets its own scroll box.
 */
export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useLocale();
  const { tip, show, hide } = useTips(collapsed);
  const toggleLabel = collapsed ? t.nav.expand : t.nav.collapse;

  return (
    <aside
      onScroll={hide}
      className="scrollbar-navy fixed inset-y-0 start-0 z-40 hidden flex-col overflow-y-auto overflow-x-hidden bg-navy pb-5 pt-6 text-white transition-[width] duration-300 ease-brand lg:flex"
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
          "relative flex shrink-0 items-center",
          collapsed ? "flex-col gap-4 px-3" : "justify-between ps-6 pe-4",
        )}
      >
        <Link href="/app" aria-label="AXELERA" className="rounded-lg">
          {collapsed ? <LogoMark variant="dark" size={26} /> : <Logo variant="dark" size={24} />}
        </Link>
        <button
          type="button"
          onClick={() => {
            hide();
            onToggle();
          }}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          onMouseEnter={show(toggleLabel)}
          onFocus={show(toggleLabel)}
          onMouseLeave={hide}
          onBlur={hide}
          className="grid size-10 place-items-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5 rtl:-scale-x-100" aria-hidden />
          ) : (
            <PanelLeftClose className="size-5 rtl:-scale-x-100" aria-hidden />
          )}
        </button>
      </div>

      <nav
        aria-label={t.nav.label}
        className={cn("relative mt-7 flex-1", collapsed ? "px-3" : "px-4")}
      >
        <NavList collapsed={collapsed} onTip={show} onTipEnd={hide} />
      </nav>

      <div className={cn("relative mt-6 shrink-0", collapsed ? "px-3" : "px-4")}>
        <BetaCard collapsed={collapsed} onTip={show} onTipEnd={hide} />
      </div>

      <CollapsedTip tip={tip} />
    </aside>
  );
}
