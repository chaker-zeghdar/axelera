"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Field } from "@/components/app/forms/Field";
import { ProductPicker } from "@/components/app/ProductPicker";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { useAddLocalPrice } from "@/hooks/useSuppliers";
import type { NewLocalPrice } from "@/lib/data/sourcing";
import { lastSevenDays } from "@/lib/forms/outcomeSchema";
import { emptyPriceValues, priceSchema, type PriceFormValues } from "@/lib/forms/supplierSchema";
import { zodResolver } from "@/lib/forms/zodResolver";
import type { LocalSupplier } from "@/lib/types";

/** "Add a price" (prompt §5.8) → local_supplier_prices for one product. */
export function PriceForm({
  supplier,
  onSaved,
  onCancel,
}: {
  supplier: LocalSupplier;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const p = t.suppliers.priceForm;
  const add = useAddLocalPrice();
  const [today] = useState(() => lastSevenDays().end);
  const [pickedName, setPickedName] = useState("");
  const resolver = useMemo(
    () => zodResolver(priceSchema(t.suppliers.validation, today)),
    [t, today],
  );
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<PriceFormValues, unknown, Omit<NewLocalPrice, "local_supplier_id">>({
    resolver,
    defaultValues: emptyPriceValues(today),
    mode: "onTouched",
  });

  const onSubmit = handleSubmit((input) =>
    add.mutate(
      { ...input, local_supplier_id: supplier.id },
      {
        onSuccess: () => {
          toast.success(p.saved);
          onSaved();
        },
        onError: (e) => toast.error(e.message),
      },
    ),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Controller
        control={control}
        name="product_id"
        render={({ field }) => (
          <ProductPicker
            label={p.product}
            value={field.value}
            valueName={pickedName}
            onChange={(id, name) => {
              field.onChange(id);
              setPickedName(name);
            }}
            error={errors.product_id?.message}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={p.price}
          inputMode="numeric"
          autoComplete="off"
          error={errors.price_da?.message}
          {...register("price_da")}
        />
        <Field
          type="date"
          label={p.observed}
          max={today}
          error={errors.observed_at?.message}
          {...register("observed_at")}
        />
        <Field
          label={p.moq}
          inputMode="numeric"
          autoComplete="off"
          error={errors.moq?.message}
          {...register("moq")}
        />
        <Field
          label={p.lead}
          inputMode="numeric"
          autoComplete="off"
          error={errors.lead_days?.message}
          {...register("lead_days")}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="soft" size="sm" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={add.isPending}>
          {add.isPending ? p.submitting : p.submit}
        </Button>
      </div>
    </form>
  );
}
