import { ArrowRight, Check, Minus, X } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CompareValue, ComparisonContent } from "@/content/types";
import { cn } from "@/lib/cn";

function Mark({
  value,
  legend,
  highlight,
}: {
  value: CompareValue;
  legend: ComparisonContent["legend"];
  highlight: boolean;
}) {
  const label = legend[value];
  if (value === "yes") {
    return (
      <span className="inline-flex items-center justify-center">
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            highlight ? "bg-white text-primary" : "bg-light text-primary",
          )}
        >
          <Check aria-hidden className="size-4" strokeWidth={3} />
        </span>
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  if (value === "no") {
    return (
      <span className="inline-flex items-center justify-center">
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            highlight ? "bg-white/15 text-white/80" : "bg-soft-white text-navy/50",
          )}
        >
          <X aria-hidden className="size-4" strokeWidth={2.6} />
        </span>
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold",
        highlight ? "bg-white/15 text-white" : "bg-amber-50 text-amber-800",
      )}
    >
      <Minus aria-hidden className="size-3.5" />
      {label}
    </span>
  );
}

export function Comparison({ content }: { content: ComparisonContent }) {
  return (
    <section aria-labelledby="compare-title" className="bg-grid relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="compare-title" />

        <Reveal className="mt-14 lg:mt-20">
          <p
            aria-hidden
            className="mb-3 flex items-center justify-end gap-1.5 text-[12px] font-bold text-navy/70 sm:hidden"
          >
            {content.scrollHint}
            <ArrowRight className="size-3.5 rtl:-scale-x-100" />
          </p>
          {/* Focusable so keyboard users can scroll the table on small screens. */}
          <div
            role="region"
            aria-labelledby="compare-title"
            tabIndex={0}
            className="relative overflow-x-auto rounded-card border border-navy/[0.06] bg-white p-2 shadow-soft sm:p-4"
          >
            <table className="w-full min-w-[640px] border-separate border-spacing-0 text-start">
              <caption className="sr-only">{content.caption}</caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="w-[40%] px-4 py-4 text-start text-[12px] font-bold uppercase tracking-[0.14em] text-navy/70"
                  >
                    {content.featureLabel}
                  </th>
                  {content.columns.map((col, i) => (
                    <th
                      key={col}
                      scope="col"
                      className={cn(
                        "px-3 py-4 text-center text-[14px] font-bold",
                        i === 0 ? "rounded-t-tile bg-primary text-white" : "text-navy/70",
                      )}
                    >
                      {i === 0 ? (
                        <span className="inline-flex items-center gap-2">
                          <LogoMark variant="dark" size={16} />
                          {col}
                        </span>
                      ) : (
                        col
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {content.rows.map((row, r) => {
                  const last = r === content.rows.length - 1;
                  return (
                    <tr key={row.label}>
                      <th
                        scope="row"
                        className={cn(
                          "px-4 py-4 text-start text-[14px] font-bold text-navy",
                          !last && "border-b border-navy/[0.06]",
                        )}
                      >
                        {row.label}
                      </th>
                      {row.values.map((value, i) => (
                        <td
                          key={i}
                          className={cn(
                            "px-3 py-4 text-center",
                            i === 0
                              ? cn(
                                  "bg-primary",
                                  last && "rounded-b-tile",
                                  !last && "border-b border-white/15",
                                )
                              : !last && "border-b border-navy/[0.06]",
                          )}
                        >
                          <Mark value={value} legend={content.legend} highlight={i === 0} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-[13px] text-navy/70">{content.footnote}</p>
        </Reveal>
      </div>
    </section>
  );
}
