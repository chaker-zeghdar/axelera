"use client";

import { Sparkles } from "lucide-react";
import { EmptyState } from "@/components/app/EmptyState";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import type { Messages } from "@/messages";

/** Temporary body for screens built in later steps: says plainly what will be here. */
export function PagePlaceholder({ page }: { page: keyof Messages["pages"]["placeholders"] }) {
  const { t } = useLocale();
  return (
    <section className="rounded-[28px] bg-white shadow-soft">
      <EmptyState
        title={t.pages.placeholders[page]}
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-deep">
            <Sparkles className="size-3.5" aria-hidden />
            {t.common.comingNext}
          </span>
        }
      />
    </section>
  );
}
