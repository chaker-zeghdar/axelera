"use client";

import { RotateCw } from "lucide-react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";

/** Plain words + a retry button. `message` is shown under the title when it helps. */
export function ErrorState({
  onRetry,
  message,
  className,
}: {
  onRetry?: () => void;
  message?: string;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center gap-3 px-6 py-10 text-center", className)}
    >
      <p className="font-bold text-navy">{t.states.errorTitle}</p>
      <p className="max-w-sm text-sm text-navy/70">{message ?? t.states.errorBody}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-4 py-2 text-sm font-bold text-navy transition hover:border-primary hover:text-deep"
        >
          <RotateCw className="size-4" aria-hidden />
          {t.common.retry}
        </button>
      ) : null}
    </div>
  );
}
