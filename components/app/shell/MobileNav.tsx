"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/brand/Logo";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { NavList, SidebarFooter } from "./Sidebar";

/**
 * Mobile navigation (below lg): a bottom sheet in a native <dialog>, which gives us the
 * focus trap, Escape to close, and an inert page behind it for free.
 */
export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, dir } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      dir={dir}
      aria-label={t.nav.label}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none translate-y-0 overflow-y-auto rounded-t-[28px] bg-navy p-0 text-white transition-[translate,display,overlay] duration-300 ease-brand backdrop:bg-navy/40 backdrop:backdrop-blur-sm starting:translate-y-full lg:hidden"
    >
      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <div aria-hidden className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/25" />
        <div className="mb-5 flex items-center justify-between">
          <Logo variant="dark" size={22} />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="grid size-10 place-items-center rounded-xl text-white/80 hover:bg-white/10"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <nav aria-label={t.nav.label}>
          <NavList onNavigate={onClose} />
        </nav>
        <div className="mt-6 border-t border-white/10 pt-5">
          <SidebarFooter />
        </div>
      </div>
    </dialog>
  );
}
