"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { categoryName } from "@/components/app/CategoryChips";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { inputClasses } from "@/components/app/forms/Field";
import { ImportRequestsSection } from "@/components/app/imports/ImportRequestsSection";
import { LocalSupplierCard } from "@/components/app/LocalSupplierCard";
import { CardGridSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { Modal } from "@/components/app/ui/Drawer";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useCategories, useWilayas } from "@/hooks/useReference";
import { useLocalSuppliers } from "@/hooks/useSuppliers";
import type { LocalSupplierFilters } from "@/lib/data/sourcing";
import type { LocalSupplier } from "@/lib/types";
import { PriceForm } from "./PriceForm";
import { SupplierForm } from "./SupplierForm";

/** Local suppliers directory (prompt §5.8): verified ones plus your own pending ones. */
export function SuppliersPage() {
  const { t, language } = useLocale();
  const s = t.suppliers;
  const { wilayaId: topWilaya } = useWilaya();
  const [filters, setFilters] = useState<LocalSupplierFilters>({});
  const [adding, setAdding] = useState(false);
  const [pricing, setPricing] = useState<LocalSupplier | null>(null);
  const suppliers = useLocalSuppliers(filters);
  const wilayas = useWilayas();
  const categories = useCategories();
  const filtered = filters.wilayaId !== undefined || filters.categoryId !== undefined;

  const addButton = (
    <Button type="button" variant="primary" size="sm" onClick={() => setAdding(true)}>
      <Plus className="size-4" aria-hidden />
      {s.add}
    </Button>
  );

  let body;
  if (suppliers.isPending) body = <CardGridSkeleton count={6} />;
  else if (suppliers.isError)
    body = (
      <ErrorState onRetry={() => void suppliers.refetch()} message={suppliers.error.message} />
    );
  else if (suppliers.data.length === 0)
    body = filtered ? (
      <EmptyState
        title={s.filteredEmpty}
        action={
          <Button type="button" variant="soft" size="sm" onClick={() => setFilters({})}>
            {s.filters.clear}
          </Button>
        }
      />
    ) : (
      <EmptyState title={s.empty} body={s.emptyHint} action={addButton} />
    );
  else
    body = (
      <>
        <p className="text-sm font-bold text-navy" aria-live="polite">
          {s.count(suppliers.data.length)}
        </p>
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {suppliers.data.map((supplier) => (
            <li key={supplier.id}>
              <LocalSupplierCard
                supplier={supplier}
                wilayas={wilayas.data ?? []}
                categories={categories.data ?? []}
                onAddPrice={setPricing}
              />
            </li>
          ))}
        </ul>
      </>
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-navy/75">{s.intro}</p>
        {addButton}
      </div>

      <ImportRequestsSection />

      <section
        aria-label={s.filters.label}
        className="grid gap-4 rounded-[28px] bg-white p-4 shadow-soft sm:grid-cols-2 sm:p-5"
      >
        <WilayaSelect
          allowAll
          label={s.filters.wilaya}
          value={filters.wilayaId ?? null}
          onChange={(id) => setFilters((f) => ({ ...f, wilayaId: id ?? undefined }))}
        />
        <label className="flex flex-col gap-1.5 text-sm font-bold text-navy">
          {s.filters.category}
          <select
            value={filters.categoryId ?? ""}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                categoryId: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            className={inputClasses}
          >
            <option value="">{s.filters.allCategories}</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c, language)}
              </option>
            ))}
          </select>
        </label>
        {filtered ? (
          <div className="flex justify-end sm:col-span-2">
            <Button type="button" variant="soft" size="sm" onClick={() => setFilters({})}>
              {s.filters.clear}
            </Button>
          </div>
        ) : null}
      </section>

      {body}

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title={s.form.title}
        description={s.form.description}
        size="lg"
      >
        {adding ? (
          <SupplierForm
            defaultWilayaId={filters.wilayaId ?? topWilaya}
            onSaved={() => setAdding(false)}
            onCancel={() => setAdding(false)}
          />
        ) : null}
      </Modal>
      <Modal
        open={pricing !== null}
        onClose={() => setPricing(null)}
        title={s.priceForm.title}
        description={pricing ? s.priceForm.description(pricing.name) : undefined}
      >
        {pricing ? (
          <PriceForm
            key={pricing.id}
            supplier={pricing}
            onSaved={() => setPricing(null)}
            onCancel={() => setPricing(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
