"use client";

import { ArrowRight, Info } from "lucide-react";
import { EmptyState } from "@/components/app/EmptyState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { formatRate } from "@/lib/money";
import { parseExplanation, type ProductScore } from "@/lib/types";
import { ProductSection } from "./Section";

/** Bar fill by value: the same three tiers as the score chip, so colour never stands alone. */
function tierClass(value: number, inverted: boolean) {
  const good = inverted ? value <= 35 : value >= 70;
  const bad = inverted ? value >= 65 : value < 40;
  return good ? "bg-deep" : bad ? "bg-slate-400" : "bg-primary";
}

function ScoreBar({
  label,
  value,
  display,
  note,
  inverted = false,
  missingLabel,
}: {
  label: string;
  /** 0–100, or null when this part has no data. */
  value: number | null;
  display: string;
  note?: string;
  inverted?: boolean;
  missingLabel: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-navy">
          {label}
          {note ? (
            <span className="whitespace-nowrap rounded-full bg-light px-2 py-0.5 text-[11px] font-bold text-navy/75">
              {note}
            </span>
          ) : null}
        </p>
        <p className="text-sm font-bold tabular-nums text-navy">
          {value === null ? <span className="text-navy/60">{missingLabel}</span> : display}
        </p>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-light" aria-hidden>
        {value !== null ? (
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-700 ease-brand",
              tierClass(value, inverted),
            )}
            style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}

/** Section 1: the winning score, its four parts, why, the next step and the sample size. */
export function ScoreSection({ score }: { score: ProductScore | null }) {
  const { t, localeTag } = useLocale();
  const s = t.product.score;
  const num = (n: number) => isolate(n.toLocaleString(localeTag));

  if (!score) {
    return (
      <ProductSection id="score" title={s.title}>
        <EmptyState compact title={s.noScore} body={s.noScoreHint} />
      </ProductSection>
    );
  }

  const explanation = parseExplanation(score.explanation);
  const noDelivery = score.sample_orders === 0;
  const delivered = score.delivered_rate === null ? null : score.delivered_rate * 100;
  // Demo explanations are written in English only (known limitation): say so to screen readers.
  const explanationLang = isDemoMode ? "en" : undefined;

  return (
    <ProductSection
      id="score"
      title={s.title}
      actions={score.is_illustrative ? <IllustrativeTag /> : null}
    >
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:gap-10">
        <div className="flex flex-col items-center gap-3 md:w-56">
          <ScoreRing
            key={score.id}
            value={score.winning_score}
            size={148}
            stroke={11}
            ariaLabel={`${s.ring}: ${score.winning_score}`}
          />
          <p className="text-center text-sm text-navy/75">
            {noDelivery ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-navy">
                <Info className="size-4 text-deep" aria-hidden />
                {t.common.notEnoughData}
              </span>
            ) : (
              s.basedOn(num(score.sample_orders), num(score.sample_sellers))
            )}
          </p>
          <p className="text-xs text-navy/65">
            {s.computed(formatDateTime(score.computed_at, localeTag))}
          </p>
        </div>

        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-8">
            <ScoreBar
              label={s.bars.delivered}
              value={delivered}
              display={isolate(formatRate(score.delivered_rate ?? 0))}
              missingLabel={noDelivery ? t.common.notEnoughData : s.missing}
            />
            <ScoreBar
              label={s.bars.demand}
              value={score.demand_score}
              display={String(score.demand_score ?? "")}
              missingLabel={s.missing}
            />
            <ScoreBar
              label={s.bars.margin}
              value={score.margin_score}
              display={String(score.margin_score ?? "")}
              missingLabel={s.missing}
            />
            <ScoreBar
              label={s.bars.competition}
              value={score.competition_score}
              display={String(score.competition_score ?? "")}
              note={s.lowerIsBetter}
              inverted
              missingLabel={s.missing}
            />
          </div>

          {explanation && explanation.why.length > 0 ? (
            <div>
              <h3 className="mb-2 text-sm font-bold text-navy">{s.why}</h3>
              <ul className="flex flex-wrap gap-2" lang={explanationLang}>
                {explanation.why.map((why) => (
                  <li
                    key={why}
                    dir="auto"
                    className="rounded-full bg-light px-3 py-1.5 text-start text-sm text-navy"
                  >
                    {why}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {explanation?.next_step ? (
            <div className="flex items-start gap-3 rounded-[20px] bg-navy p-4 text-white">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15">
                <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold uppercase tracking-wide text-white/80">
                  {s.nextStep}
                </h3>
                <p dir="auto" lang={explanationLang} className="mt-0.5 text-start font-bold">
                  {explanation.next_step}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </ProductSection>
  );
}
