"use client";

import { AlertTriangle, CheckCircle2, RotateCcw, TrendingDown } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/app/ErrorState";
import { inputClasses } from "@/components/app/forms/Field";
import { ListSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { NumberField } from "@/components/landing/calculator/NumberField";
import { Button } from "@/components/ui/Button";
import {
  useKeptSuppliers,
  useLocalPrices,
  useProductOutcomes,
  useProfitCalcs,
  useSaveProfitCalc,
} from "@/hooks/useProductPage";
import { useAppSettings, useWilayas } from "@/hooks/useReference";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import type { CalculatorField } from "@/content/types";
import { formatDate } from "@/lib/dates";
import { formatDA, formatRate } from "@/lib/money";
import { computeProfit, verdictFor, type ProfitInputs, type Verdict } from "@/lib/profit";
import { profitDefaults, type ProfitDefaults } from "@/lib/productProfit";
import type { ProductScore, ProfitCalc, Wilaya } from "@/lib/types";
import { ProductSection } from "./Section";

type FieldKey = keyof ProfitInputs;

const RANGES: Record<FieldKey, Omit<CalculatorField, "label">> = {
  buyPrice: { min: 0, max: 8000, step: 50, unit: "DA" },
  sellPrice: { min: 0, max: 12000, step: 50, unit: "DA" },
  adCostPerOrder: { min: 0, max: 2000, step: 10, unit: "DA" },
  deliveryFee: { min: 0, max: 1500, step: 10, unit: "DA" },
  refusalRate: { min: 0, max: 90, step: 1, unit: "%" },
  returnFee: { min: 0, max: 1000, step: 10, unit: "DA" },
};

const VERDICT_STYLE: Record<Verdict, { className: string; Icon: typeof CheckCircle2 }> = {
  good: { className: "bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  thin: { className: "bg-amber-50 text-amber-800", Icon: AlertTriangle },
  loss: { className: "bg-red-50 text-red-700", Icon: TrendingDown },
};

/** Section 6: the landing page's profit maths, pre-filled from your data, saved as runs. */
export function ProfitSection({
  productId,
  wilayaId,
  score,
}: {
  productId: string;
  wilayaId: number | null;
  score: ProductScore | null;
}) {
  const { t } = useLocale();
  const kept = useKeptSuppliers(productId);
  const prices = useLocalPrices(productId);
  const logs = useProductOutcomes(productId);
  const wilayas = useWilayas();
  const settings = useAppSettings();

  const loading =
    kept.isPending || prices.isPending || logs.isPending || wilayas.isPending || settings.isPending;
  const failed = kept.isError || prices.isError || logs.isError;

  return (
    <ProductSection id="profit" title={t.product.profit.title} intro={t.product.profit.intro}>
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <ListSkeleton rows={6} />
          <Skeleton className="h-72 rounded-[22px]" />
        </div>
      ) : failed ? (
        <ErrorState
          onRetry={() => {
            void kept.refetch();
            void prices.refetch();
            void logs.refetch();
          }}
        />
      ) : (
        <ProfitCalculator
          // New defaults (another wilaya) start a fresh calculation.
          key={wilayaId ?? "all"}
          productId={productId}
          wilayaId={wilayaId}
          wilaya={wilayas.data?.find((w) => w.id === wilayaId) ?? null}
          defaults={profitDefaults({
            kept: kept.data ?? [],
            localPrices: prices.data ?? [],
            logs: logs.data ?? [],
            wilayaDeliveryFee:
              wilayas.data?.find((w) => w.id === wilayaId)?.example_delivery_fee_da ?? null,
            scoreDeliveredRate: score && score.sample_orders > 0 ? score.delivered_rate : null,
            usdToDzd: settings.data?.usdToDzd ?? null,
          })}
        />
      )}
    </ProductSection>
  );
}

function ProfitCalculator({
  productId,
  wilayaId,
  wilaya,
  defaults,
}: {
  productId: string;
  wilayaId: number | null;
  wilaya: Wilaya | null;
  defaults: ProfitDefaults;
}) {
  const { t, language, localeTag } = useLocale();
  const p = t.product.profit;
  // Only what you changed is stored: the rest follows the pre-filled values as data loads.
  const [edited, setEdited] = useState<Partial<ProfitInputs>>({});
  const [label, setLabel] = useState("");
  const save = useSaveProfitCalc(productId);
  const values: ProfitInputs = { ...defaults.values, ...edited };
  const result = computeProfit(values);
  const verdict = verdictFor(result, values.sellPrice);
  const { className: verdictClass, Icon: VerdictIcon } = VERDICT_STYLE[verdict];

  const set = (key: FieldKey) => (v: number) =>
    setEdited((prev) => ({ ...prev, [key]: key === "refusalRate" ? v / 100 : v }));

  const placeName = wilaya ? wilayaLabel(wilaya, language) : t.common.allAlgeria;
  const note = (key: FieldKey): string | undefined => {
    if (key in edited) return undefined;
    const src = defaults.sources;
    switch (key) {
      case "buyPrice":
        return src.buy === "preferred"
          ? p.source.preferred
          : src.buy === "cheapest_local"
            ? p.source.cheapestLocal
            : p.source.example;
      case "sellPrice":
        return src.sell === "logs" ? p.source.logs : p.source.example;
      case "deliveryFee":
        return src.delivery === "wilaya" ? p.source.wilaya(placeName) : p.source.example;
      case "refusalRate":
        return src.refusal === "logs"
          ? p.source.refusalLogs
          : src.refusal === "score"
            ? p.source.refusalScore
            : p.source.example;
      default:
        return p.source.example;
    }
  };

  const fieldLabels: Record<FieldKey, string> = {
    buyPrice: p.fields.buyPrice,
    sellPrice: p.fields.sellPrice,
    adCostPerOrder: p.fields.adCost,
    deliveryFee: p.fields.deliveryFee,
    refusalRate: p.fields.refusalRate,
    returnFee: p.fields.returnFee,
  };

  const onSave = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(
      {
        product_id: productId,
        wilaya_id: wilayaId,
        label: label.trim() || null,
        buy_price_da: Math.round(values.buyPrice),
        sell_price_da: Math.round(values.sellPrice),
        ad_cost_per_order_da: Math.round(values.adCostPerOrder),
        delivery_fee_da: Math.round(values.deliveryFee),
        return_fee_da: Math.round(values.returnFee),
        refusal_rate: Math.round(values.refusalRate * 10_000) / 10_000,
        profit_per_delivered_da: Math.round(result.profitPerDelivered),
        profit_per_100_orders_da: Math.round(result.profit),
        breakeven_refusal_rate: Math.round(result.breakEvenRefusalRate * 10_000) / 10_000,
      },
      {
        onSuccess: () => {
          toast.success(p.saved);
          setLabel("");
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  const load = (calc: ProfitCalc) =>
    setEdited({
      buyPrice: calc.buy_price_da,
      sellPrice: calc.sell_price_da,
      adCostPerOrder: calc.ad_cost_per_order_da,
      deliveryFee: calc.delivery_fee_da,
      refusalRate: Number(calc.refusal_rate),
      returnFee: calc.return_fee_da,
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div>
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          {(Object.keys(RANGES) as FieldKey[]).map((key) => (
            <NumberField
              key={key}
              field={{ ...RANGES[key], label: fieldLabels[key] }}
              value={key === "refusalRate" ? Math.round(values.refusalRate * 100) : values[key]}
              onChange={set(key)}
              note={note(key)}
            />
          ))}
        </div>
        <p className="mt-5 text-xs text-navy/65">{p.assumption}</p>
        {Object.keys(edited).length > 0 ? (
          <button
            type="button"
            onClick={() => setEdited({})}
            className="mt-3 inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-bold text-deep hover:bg-light"
          >
            <RotateCcw className="size-4" aria-hidden />
            {p.reset}
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-[22px] bg-navy p-5 text-white" aria-live="polite">
          <p className="text-sm text-white/80">{p.perDelivered}</p>
          <p dir="ltr" className="text-start text-3xl font-bold tabular-nums">
            {formatDA(result.profitPerDelivered, { signed: true })}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
            <div>
              <dt className="text-xs text-white/75">{p.per100}</dt>
              <dd dir="ltr" className="text-start text-lg font-bold tabular-nums">
                {formatDA(result.profit, { signed: true })}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-white/75">{p.breakEven}</dt>
              <dd className="text-lg font-bold tabular-nums">
                {isolate(formatRate(result.breakEvenRefusalRate))}
              </dd>
            </div>
          </dl>
          <p
            className={cn(
              "mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold",
              verdictClass,
            )}
          >
            <VerdictIcon className="size-4" aria-hidden />
            {p.verdicts[verdict]}
          </p>
        </div>

        <form onSubmit={onSave} className="flex flex-col gap-2">
          <label htmlFor="profit-label" className="text-sm font-bold text-navy">
            {p.label}
          </label>
          <input
            id="profit-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={60}
            placeholder={p.labelPlaceholder}
            className={inputClasses}
          />
          <Button type="submit" variant="primary" size="sm" disabled={save.isPending}>
            {save.isPending ? p.saving : p.save}
          </Button>
        </form>

        <ProfitHistory productId={productId} onLoad={load} localeTag={localeTag} />
      </div>
    </div>
  );
}

function ProfitHistory({
  productId,
  onLoad,
  localeTag,
}: {
  productId: string;
  onLoad: (calc: ProfitCalc) => void;
  localeTag: string;
}) {
  const { t, language } = useLocale();
  const p = t.product.profit;
  const calcs = useProfitCalcs(productId);
  const wilayas = useWilayas().data ?? [];

  return (
    <div>
      <h3 className="mb-2 text-sm font-bold text-navy">{p.history}</h3>
      {calcs.isPending ? (
        <ListSkeleton rows={2} />
      ) : calcs.isError ? (
        <ErrorState onRetry={() => void calcs.refetch()} />
      ) : calcs.data.length === 0 ? (
        <p className="text-sm text-navy/65">{p.historyEmpty}</p>
      ) : (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {calcs.data.map((calc) => {
            const date = formatDate(calc.created_at, localeTag);
            const per100 = calc.profit_per_100_orders_da ?? 0;
            const wilaya = wilayas.find((w) => w.id === calc.wilaya_id);
            return (
              <li
                key={calc.id}
                className="flex items-center gap-3 rounded-[16px] bg-soft-white p-3"
              >
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="truncate text-start text-sm font-bold text-navy">
                    {calc.label ?? p.untitled}
                  </p>
                  <p className="truncate text-xs text-navy/65">
                    {date}
                    {wilaya ? ` · ${wilayaLabel(wilaya, language)}` : ""}
                  </p>
                  <p className="truncate text-xs text-navy/75">
                    {p.historyLine(
                      isolate(formatDA(calc.buy_price_da)),
                      isolate(formatDA(calc.sell_price_da)),
                      isolate(formatRate(Number(calc.refusal_rate))),
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    dir="ltr"
                    className={cn(
                      "text-sm font-bold tabular-nums",
                      per100 > 0 ? "text-emerald-800" : "text-red-700",
                    )}
                  >
                    {formatDA(per100, { signed: true })}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLoad(calc)}
                    aria-label={p.loadLabel(date)}
                    className="rounded-full px-2 py-1 text-xs font-bold text-deep hover:bg-light"
                  >
                    {p.load}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
