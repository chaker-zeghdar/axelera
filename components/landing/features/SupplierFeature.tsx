import { Globe2, Store } from "lucide-react";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { FeaturesContent } from "@/content/types";
import { cn } from "@/lib/cn";
import { formatDa } from "@/lib/format";
import { BentoCard } from "./BentoCard";

export function SupplierFeature({
  content,
  illustrative,
}: {
  content: FeaturesContent["suppliers"];
  illustrative: string;
}) {
  return (
    <BentoCard title={content.title} text={content.text} className="lg:col-span-2" visualFirst>
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <IllustrativeTag label={illustrative} />
        </div>
        {content.rows.map((row, i) => {
          const Icon = i === 0 ? Store : Globe2;
          return (
            <div
              key={row.kind}
              className={cn(
                "rounded-tile border p-4",
                i === 0 ? "border-primary/25 bg-light/70" : "border-navy/[0.07] bg-soft-white",
              )}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-xl",
                    i === 0 ? "bg-primary text-white" : "bg-white text-navy/70",
                  )}
                >
                  <Icon aria-hidden className="size-4" />
                </span>
                <p className="text-[14px] font-bold text-navy">
                  {row.kind} <span className="font-medium text-navy/70">· {row.place}</span>
                </p>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <dt className="text-navy/70">{content.priceLabel}</dt>
                  <dd className="font-bold text-navy">{formatDa(row.priceDa)}</dd>
                </div>
                <div>
                  <dt className="text-navy/70">{content.minLabel}</dt>
                  <dd className="font-bold text-navy">{row.minQty}</dd>
                </div>
                <div>
                  <dt className="text-navy/70">{content.timeLabel}</dt>
                  <dd className="font-bold text-navy">{row.leadTime}</dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>
    </BentoCard>
  );
}
