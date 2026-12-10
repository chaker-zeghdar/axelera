"use client";

import { Check } from "lucide-react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import type { Category, Language } from "@/lib/types";

export function categoryName(category: Category, language: Language): string {
  if (language === "ar") return category.name_ar;
  if (language === "en") return category.name_en;
  return category.name_fr;
}

/** Multi-select category chips (toggle buttons with aria-pressed). */
export function CategoryChips({
  categories,
  value,
  onChange,
  label,
  describedBy,
  className,
}: {
  categories: readonly Category[];
  value: readonly number[];
  onChange: (ids: number[]) => void;
  label: string;
  describedBy?: string;
  className?: string;
}) {
  const { language } = useLocale();
  const toggle = (id: number) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {categories.map((category) => {
        const on = value.includes(category.id);
        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(category.id)}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold transition",
              on
                ? "border-deep bg-deep text-white"
                : "border-navy/15 bg-white text-navy hover:border-primary/60",
            )}
          >
            {on ? <Check className="size-4" aria-hidden /> : null}
            {categoryName(category, language)}
          </button>
        );
      })}
    </div>
  );
}
