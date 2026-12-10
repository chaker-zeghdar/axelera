"use client";

import { BarChart3, Check, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { menuItems, onMenuKeyDown } from "@/components/app/ui/menuKeys";
import { useDismiss } from "@/components/app/ui/useDismiss";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import type { Language } from "@/lib/types";
import { useSignOut } from "./useSignOut";

const ITEM =
  "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-start text-sm font-bold text-navy/85 transition hover:bg-soft-white hover:text-navy focus-visible:bg-soft-white";

/**
 * Avatar button (initial in a gradient circle, never a photo) opening the account menu:
 * name, email, plan badges, Settings, Usage, Sign out. On phones it also holds the
 * language choice, since the top bar has no room for the dropdown there.
 */
export function ProfileMenu() {
  const { t, language, setLanguage } = useLocale();
  const { data: viewer } = useViewer();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, panelRef, triggerRef);

  useEffect(() => {
    if (!open) return;
    // First item on screen (the language items are hidden from md up).
    menuItems(panelRef.current)[0]?.focus();
  }, [open]);

  if (!viewer) return <Skeleton className="size-10 shrink-0 rounded-full" />;

  const name = viewer.profile.full_name?.trim() || viewer.email || "—";
  const initial = name.charAt(0).toUpperCase();
  const { plan, role } = viewer.profile;
  const languages: readonly Language[] = ["fr", "ar", "en"];

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.profile.menu}: ${name}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="grid size-10 place-items-center rounded-full bg-[linear-gradient(135deg,#5BB4F5,#087FD1)] text-sm font-bold text-white shadow-[0_8px_18px_-10px_rgba(8,127,209,0.9)] transition hover:brightness-105"
      >
        {initial}
      </button>

      {open ? (
        <div
          ref={panelRef}
          role="menu"
          aria-label={t.profile.menu}
          onKeyDown={(e) => onMenuKeyDown(e, panelRef.current)}
          className="absolute end-0 top-[calc(100%+8px)] z-50 w-[min(300px,calc(100vw-2rem))] rounded-[22px] border border-navy/[0.06] bg-white p-2 shadow-lift"
        >
          <div className="flex items-start gap-3 px-2.5 pb-3 pt-2">
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#5BB4F5,#087FD1)] text-base font-bold text-white"
            >
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-navy">{name}</p>
              {viewer.email ? (
                <p dir="ltr" className="truncate text-start text-xs text-navy/70">
                  {viewer.email}
                </p>
              ) : null}
              <p className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-light px-2 py-0.5 text-[11px] font-bold text-deep">
                  {plan === "beta" ? t.profile.betaBadge : t.profile.plan[plan]}
                </span>
                {role === "admin" ? (
                  <span className="rounded-full bg-navy px-2 py-0.5 text-[11px] font-bold text-white">
                    {t.profile.admin}
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          {/* Language, phones only (the dropdown sits in the top bar from md up). */}
          <div
            role="group"
            aria-label={t.language.label}
            className="border-t border-navy/[0.06] py-1.5 md:hidden"
          >
            {languages.map((lang) => (
              <button
                key={lang}
                type="button"
                role="menuitemradio"
                aria-checked={lang === language}
                lang={lang}
                onClick={() => setLanguage(lang)}
                className={cn(ITEM, "justify-between", lang === language && "bg-light")}
              >
                {t.language.full[lang]}
                {lang === language ? <Check className="size-4 text-primary" aria-hidden /> : null}
              </button>
            ))}
          </div>

          <div className="border-t border-navy/[0.06] pt-1.5">
            <Link href="/app/settings" role="menuitem" onClick={close} className={ITEM}>
              <Settings className="size-[18px] text-navy/60" aria-hidden />
              {t.profile.settings}
            </Link>
            <Link href="/app/settings#usage" role="menuitem" onClick={close} className={ITEM}>
              <BarChart3 className="size-[18px] text-navy/60" aria-hidden />
              {t.profile.usage}
            </Link>
            <button
              type="button"
              role="menuitem"
              disabled={signOut.pending}
              onClick={() => void signOut.run()}
              className={cn(ITEM, "hover:text-red-700 disabled:opacity-60")}
            >
              <LogOut className="size-[18px] text-navy/60 rtl:rotate-180" aria-hidden />
              {t.profile.signOut}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
