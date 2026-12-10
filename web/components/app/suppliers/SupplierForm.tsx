"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CategoryChips } from "@/components/app/CategoryChips";
import { Field, inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useCategories } from "@/hooks/useReference";
import { useAddLocalSupplier } from "@/hooks/useSuppliers";
import type { NewLocalSupplier } from "@/lib/data/sourcing";
import {
  emptySupplierValues,
  supplierSchema,
  type SupplierFormValues,
} from "@/lib/forms/supplierSchema";
import { zodResolver } from "@/lib/forms/zodResolver";

/** "Add a supplier" (prompt §5.8) → local_suppliers with verified = false. */
export function SupplierForm({
  defaultWilayaId,
  onSaved,
  onCancel,
}: {
  defaultWilayaId: number | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const f = t.suppliers.form;
  const categories = useCategories();
  const add = useAddLocalSupplier();
  const [defaults] = useState(() => emptySupplierValues(defaultWilayaId));
  const resolver = useMemo(() => zodResolver(supplierSchema(t.suppliers.validation)), [t]);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<SupplierFormValues, unknown, NewLocalSupplier>({
    resolver,
    defaultValues: defaults,
    mode: "onTouched",
  });

  const onSubmit = handleSubmit((input) =>
    add.mutate(input, {
      onSuccess: () => {
        toast.success(f.saved);
        onSaved();
      },
      onError: (e) => toast.error(e.message),
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Field
        label={f.name}
        placeholder={f.namePlaceholder}
        autoComplete="organization"
        error={errors.name?.message}
        {...register("name")}
      />
      <div>
        <Controller
          control={control}
          name="wilaya_id"
          render={({ field }) => (
            <WilayaSelect value={field.value} onChange={field.onChange} label={f.wilaya} />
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
          label={f.city}
          placeholder={f.cityPlaceholder}
          error={errors.city?.message}
          {...register("city")}
        />
        <Field label={f.address} error={errors.address?.message} {...register("address")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={f.phone}
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete="off"
          hint={f.contactHint}
          error={errors.phone?.message}
          {...register("phone")}
        />
        <Field
          label={f.whatsapp}
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete="off"
          error={errors.whatsapp?.message}
          {...register("whatsapp")}
        />
      </div>
      <div>
        <p id="supplier-categories" className="mb-1.5 text-sm font-bold text-navy">
          {f.categories}
        </p>
        <Controller
          control={control}
          name="category_ids"
          render={({ field }) => (
            <CategoryChips
              categories={categories.data ?? []}
              value={field.value}
              onChange={field.onChange}
              label={f.categories}
            />
          )}
        />
        {errors.category_ids?.message ? (
          <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
            {errors.category_ids.message}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor="supplier-notes" className="mb-1.5 block text-sm font-bold text-navy">
          {f.notes}
        </label>
        <textarea
          id="supplier-notes"
          rows={3}
          placeholder={f.notesPlaceholder}
          aria-invalid={errors.notes ? true : undefined}
          className={`${inputClasses} h-auto py-3`}
          {...register("notes")}
        />
        {errors.notes?.message ? (
          <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
            {errors.notes.message}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="soft" size="sm" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={add.isPending}>
          {add.isPending ? f.submitting : f.submit}
        </Button>
      </div>
    </form>
  );
}
