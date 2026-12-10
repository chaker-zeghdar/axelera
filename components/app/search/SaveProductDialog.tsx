"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { categoryName } from "@/components/app/CategoryChips";
import { Field, FormNotice, inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Modal } from "@/components/app/ui/Drawer";
import { Button } from "@/components/ui/Button";
import { useCategories } from "@/hooks/useReference";
import { useSaveProductFromSearch } from "@/hooks/useSearch";
import { cn } from "@/lib/cn";
import { WorkerError } from "@/lib/data/worker";
import { zodResolver } from "@/lib/forms/zodResolver";
import type { Messages } from "@/messages";

const saveSchema = (m: Messages["search"]["save"]) =>
  z.object({
    name: z.string().trim().min(1, { error: m.nameRequired }).max(120),
    category_id: z.coerce.number<string>().int().positive({ error: m.categoryRequired }),
  });

/** "Save as product": name + category → the worker creates it → the product page. */
export function SaveProductDialog({
  open,
  onClose,
  searchId,
  defaultCategoryId,
}: {
  open: boolean;
  onClose: () => void;
  searchId: number;
  defaultCategoryId?: number | null;
}) {
  const { t, language } = useLocale();
  const m = t.search.save;
  const router = useRouter();
  const categories = useCategories();
  const save = useSaveProductFromSearch(searchId);
  const resolver = useMemo(() => zodResolver(saveSchema(m)), [m]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<
    z.input<ReturnType<typeof saveSchema>>,
    unknown,
    z.output<ReturnType<typeof saveSchema>>
  >({
    resolver,
    defaultValues: { name: "", category_id: defaultCategoryId ? String(defaultCategoryId) : "" },
  });

  const onSubmit = handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: ({ product_id }) => {
        toast.success(m.done);
        onClose();
        router.push(`/app/products/${product_id}`);
      },
    }),
  );

  const failure = save.error;

  return (
    <Modal open={open} onClose={onClose} title={m.title} description={m.body}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {failure ? (
          <FormNotice tone="error">
            {failure instanceof WorkerError && failure.isBudgetReached
              ? t.spend.limitReached
              : failure.message}
          </FormNotice>
        ) : null}
        <Field
          label={m.name}
          placeholder={m.namePlaceholder}
          autoFocus
          error={errors.name?.message}
          {...register("name")}
        />
        <div>
          <label htmlFor="save-category" className="mb-1.5 block text-sm font-bold text-navy">
            {m.category}
          </label>
          <select
            id="save-category"
            aria-invalid={errors.category_id ? true : undefined}
            aria-describedby={errors.category_id ? "save-category-error" : undefined}
            className={cn(inputClasses, "appearance-auto")}
            {...register("category_id")}
          >
            <option value="">{m.categoryPlaceholder}</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c, language)}
              </option>
            ))}
          </select>
          {errors.category_id ? (
            <p
              id="save-category-error"
              role="alert"
              className="mt-1.5 text-sm font-bold text-red-700"
            >
              {errors.category_id.message}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button type="button" variant="soft" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? m.pending : m.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
