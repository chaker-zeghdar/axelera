"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Field, inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useLogOutcome } from "@/hooks/useProductPage";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import type { OutcomeInput } from "@/lib/data/outcomes";
import {
  deliveredRatePreview,
  emptyOutcomeValues,
  outcomeSchema,
  type OutcomeFormValues,
} from "@/lib/forms/outcomeSchema";
import { zodResolver } from "@/lib/forms/zodResolver";
import { formatRate } from "@/lib/money";
import { CHANNELS } from "@/lib/types";

/**
 * "Log results" (prompt §5.6), shared by the product page and the Results page.
 * Validation mirrors the outcome_logs checks; a live delivered-rate preview shows while typing.
 */
export function OutcomeForm({
  productId,
  productName,
  defaultWilayaId,
  onSaved,
  onCancel,
}: {
  productId: string;
  productName: string;
  defaultWilayaId: number | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const o = t.outcome;
  const save = useLogOutcome();
  const [defaults] = useState(() => emptyOutcomeValues(productId, defaultWilayaId));
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<OutcomeFormValues, unknown, OutcomeInput>({
    resolver: zodResolver(outcomeSchema(o.validation)),
    defaultValues: defaults,
    mode: "onTouched",
  });

  const [orders, delivered, returned] = useWatch({
    control,
    name: ["orders_total", "delivered", "returned"],
  });
  const rate = deliveredRatePreview(orders, delivered);
  const toNumber = (s: string) => Number(s.replace(/[\s  ]/g, "")) || 0;
  // Parcels neither delivered nor returned yet: shown so a missing "returned" is noticed.
  const pending =
    rate === null ? null : toNumber(orders) - toNumber(delivered) - toNumber(returned);

  const onSubmit = handleSubmit((input) =>
    save.mutate(input, {
      onSuccess: () => {
        toast.success(o.saved);
        onSaved();
      },
      onError: (e) => toast.error(e.message),
    }),
  );

  const count = (name: "orders_total" | "delivered" | "returned", label: string) => (
    <Field
      label={label}
      inputMode="numeric"
      autoComplete="off"
      error={errors[name]?.message}
      {...register(name)}
    />
  );
  const amount = (
    name: "sell_price_da" | "buy_price_da" | "ad_spend_da" | "delivery_fee_da" | "return_fee_da",
    label: string,
  ) => (
    <Field
      label={label}
      inputMode="numeric"
      autoComplete="off"
      error={errors[name]?.message}
      {...register(name)}
    />
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <p className="mb-1.5 text-sm font-bold text-navy">{o.product}</p>
        <p dir="auto" className="rounded-[16px] bg-light px-4 py-3 text-start font-bold text-navy">
          {productName}
        </p>
      </div>

      <div>
        <Controller
          control={control}
          name="wilaya_id"
          render={({ field }) => (
            <WilayaSelect value={field.value} onChange={field.onChange} label={o.wilaya} />
          )}
        />
        {errors.wilaya_id?.message ? (
          <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
            {errors.wilaya_id.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          type="date"
          label={o.periodStart}
          error={errors.period_start?.message}
          {...register("period_start")}
        />
        <Field
          type="date"
          label={o.periodEnd}
          error={errors.period_end?.message}
          {...register("period_end")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {count("orders_total", o.ordersTotal)}
        {count("delivered", o.delivered)}
        {count("returned", o.returned)}
      </div>

      <div
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[16px] px-4 py-3 text-sm font-bold",
          rate === null ? "bg-soft-white text-navy/65" : "bg-light text-navy",
        )}
      >
        <span>{rate === null ? o.previewEmpty : o.preview(isolate(formatRate(rate)))}</span>
        {pending !== null && pending > 0 ? (
          <span className="font-normal text-navy/70">{o.pending(String(pending))}</span>
        ) : null}
      </div>

      <fieldset className="rounded-[20px] border border-navy/10 p-4">
        <legend className="px-1 text-sm font-bold text-navy/70">{o.optional}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {amount("sell_price_da", o.sellPrice)}
          {amount("buy_price_da", o.buyPrice)}
          {amount("ad_spend_da", o.adSpend)}
          {amount("delivery_fee_da", o.deliveryFee)}
          {amount("return_fee_da", o.returnFee)}
          <div>
            <label htmlFor="outcome-channel" className="mb-1.5 block text-sm font-bold text-navy">
              {o.channel}
            </label>
            <select id="outcome-channel" className={inputClasses} {...register("channel")}>
              <option value="">{o.channelNone}</option>
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {o.channels[c]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <p className="text-xs text-navy/65">{o.privacy}</p>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="soft" size="sm" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={save.isPending}>
          {save.isPending ? o.submitting : o.submit}
        </Button>
      </div>
    </form>
  );
}
