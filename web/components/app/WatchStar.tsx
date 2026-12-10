"use client";

import { Star } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWatchProduct } from "@/hooks/useProductPage";
import { cn } from "@/lib/cn";

/** The watch toggle on product cards and table rows: a star button with a full label. */
export function WatchStar({
  productId,
  productName,
  watched,
  wilayaId,
  className,
}: {
  productId: string;
  productName: string;
  watched: boolean;
  wilayaId: number | null;
  className?: string;
}) {
  const { t } = useLocale();
  const watch = useWatchProduct(productId);
  const on = watch.isPending ? Boolean(watch.variables?.watched) : watched;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={t.catalog.watch(productName)}
      onClick={(e) => {
        // Cards are links: the star must not open the product.
        e.preventDefault();
        e.stopPropagation();
        watch.mutate(
          { watched: !on, wilayaId },
          {
            onSuccess: (_, input) =>
              toast.success(input.watched ? t.product.watchAdded : t.product.watchRemoved),
            onError: (err) => toast.error(err.message),
          },
        );
      }}
      className={cn(
        "relative z-10 grid size-10 shrink-0 place-items-center rounded-full transition",
        on
          ? "bg-deep text-white hover:bg-navy"
          : "bg-white text-navy/70 hover:bg-light hover:text-navy",
        className,
      )}
    >
      <Star className={cn("size-[18px]", on && "fill-current")} aria-hidden />
    </button>
  );
}
