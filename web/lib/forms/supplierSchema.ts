import { z } from "zod";
import type { NewLocalPrice, NewLocalSupplier } from "@/lib/data/sourcing";
import { whatsappLink } from "@/lib/whatsapp";
import type { Messages } from "@/messages";

/**
 * "Add a supplier" and "Add a price" (prompt §5.8). Mirrors local_suppliers and
 * local_supplier_prices in 0001_init.sql: name is required, price_da ≥ 0 (a CHECK),
 * moq is an integer, lead_days a smallint, observed_at a date.
 */

type V = Messages["suppliers"]["validation"];

export interface SupplierFormValues {
  name: string;
  wilaya_id: number | null;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  category_ids: number[];
  notes: string;
}

export const emptySupplierValues = (wilayaId: number | null): SupplierFormValues => ({
  name: "",
  wilaya_id: wilayaId,
  city: "",
  address: "",
  phone: "",
  whatsapp: "",
  category_ids: [],
  notes: "",
});

/** Trimmed text; empty becomes null (the columns are nullable). */
const optionalText = (max: number, v: V) =>
  z
    .string()
    .trim()
    .max(max, { error: v.tooLong(max) })
    .transform((s) => (s === "" ? null : s));

/** A phone typed any way ("0555 12 34 56", "+213…"); stored as typed, checked for digits. */
const phone = (v: V) =>
  optionalText(30, v).refine((s) => s === null || whatsappLink(s) !== null, {
    error: v.phone,
  });

export const supplierSchema = (v: V) =>
  z
    .object({
      name: z
        .string()
        .trim()
        .min(2, { error: v.nameRequired })
        .max(120, { error: v.tooLong(120) }),
      wilaya_id: z
        .number()
        .int()
        .positive()
        .nullable()
        .refine((id) => id !== null, { error: v.wilayaRequired }),
      city: optionalText(80, v),
      address: optionalText(200, v),
      phone: phone(v),
      whatsapp: phone(v),
      category_ids: z.array(z.number().int().positive()).min(1, { error: v.categoryRequired }),
      notes: optionalText(500, v),
    })
    .superRefine((s, ctx) => {
      if (s.phone === null && s.whatsapp === null) {
        ctx.addIssue({ code: "custom", path: ["phone"], message: v.contactRequired });
      }
    })
    .transform((s): NewLocalSupplier => s);

export interface PriceFormValues {
  product_id: string;
  price_da: string;
  moq: string;
  lead_days: string;
  observed_at: string;
}

export const emptyPriceValues = (today: string): PriceFormValues => ({
  product_id: "",
  price_da: "",
  moq: "",
  lead_days: "",
  observed_at: today,
});

const clean = (s: string) => s.replace(/[\s  ]/g, "");

/** A whole number typed as text, within [min, max]; empty is null unless required. */
function whole(v: V, { min, max, required }: { min: number; max: number; required: boolean }) {
  return z
    .string()
    .transform(clean)
    .superRefine((s, ctx) => {
      if (s === "") {
        if (required) ctx.addIssue({ code: "custom", message: v.priceRequired });
        return;
      }
      if (s.startsWith("-")) ctx.addIssue({ code: "custom", message: v.notNegative });
      else if (!/^\d+$/.test(s)) ctx.addIssue({ code: "custom", message: v.wholeNumber });
      else if (Number(s) < min || Number(s) > max)
        ctx.addIssue({ code: "custom", message: v.between(min, max) });
    })
    .transform((s) => (s === "" ? null : Number(s)));
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const priceSchema = (v: V, today: string) =>
  z
    .object({
      product_id: z.string().min(1, { error: v.productRequired }),
      price_da: whole(v, { min: 0, max: 100_000_000, required: true }),
      moq: whole(v, { min: 1, max: 1_000_000, required: false }),
      lead_days: whole(v, { min: 0, max: 365, required: false }),
      observed_at: z
        .string()
        .regex(DATE, { error: v.dateRequired })
        .refine((d) => d <= today, { error: v.dateFuture }),
    })
    .transform((p): Omit<NewLocalPrice, "local_supplier_id"> => ({
      product_id: p.product_id,
      price_da: p.price_da ?? 0,
      moq: p.moq,
      lead_days: p.lead_days,
      observed_at: p.observed_at,
    }));
