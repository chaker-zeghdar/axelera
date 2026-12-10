"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";

function useModalDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

/**
 * Side drawer in a native <dialog> (focus trap, Escape, inert page). Slides in from the
 * end side: the right in French/English, the left in Arabic.
 */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const { t, dir } = useLocale();
  const ref = useModalDialog(open);
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      dir={dir}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "fixed inset-y-0 end-0 start-auto m-0 h-dvh max-h-none w-[min(560px,100vw)] max-w-none bg-white p-0 text-navy shadow-lift",
        "translate-x-0 transition-[translate,display,overlay] duration-300 ease-brand",
        "backdrop:bg-navy/40 backdrop:backdrop-blur-sm",
        "starting:translate-x-full rtl:starting:-translate-x-full",
        className,
      )}
    >
      {open ? (
        <div className="flex h-full flex-col">
          <header className="flex items-start gap-3 border-b border-navy/[0.06] px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-bold leading-snug text-navy">
                {title}
              </h2>
              {subtitle ? <div className="mt-0.5 text-sm text-navy/70">{subtitle}</div> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="grid size-10 shrink-0 place-items-center rounded-full text-navy/70 transition hover:bg-light hover:text-navy"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
            {children}
          </div>
          {footer ? (
            <footer className="border-t border-navy/[0.06] px-5 py-4 sm:px-6">{footer}</footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

/** Centered modal in a native <dialog>, for short forms. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** md: short confirmations and forms; lg: longer forms (log results). */
  size?: "md" | "lg";
}) {
  const { t, dir } = useLocale();
  const ref = useModalDialog(open);
  const titleId = useId();
  const descId = useId();

  return (
    <dialog
      ref={ref}
      dir={dir}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-[28px] bg-white p-0 text-navy shadow-lift",
        size === "lg" ? "w-[min(640px,calc(100vw-2rem))]" : "w-[min(480px,calc(100vw-2rem))]",
        "scale-100 opacity-100 transition-[scale,opacity,display,overlay] duration-200 ease-brand",
        "backdrop:bg-navy/40 backdrop:backdrop-blur-sm starting:scale-95 starting:opacity-0",
      )}
    >
      {open ? (
        <div className="p-6 sm:p-7">
          <div className="flex items-start gap-3">
            <h2 id={titleId} className="min-w-0 flex-1 text-xl font-bold text-navy">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="-me-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-navy/70 transition hover:bg-light hover:text-navy"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {description ? (
            <p id={descId} className="mt-1.5 text-sm text-navy/70">
              {description}
            </p>
          ) : null}
          <div className="mt-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
