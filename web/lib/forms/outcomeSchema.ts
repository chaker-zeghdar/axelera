import { z } from "zod";
import type { OutcomeInput } from "@/lib/data/outcomes";
import { CHANNELS, type Channel, type OutcomeLog } from "@/lib/types";
import type { Messages } from "@/messages";

/**
 * The "Log results" form (prompt §5.6). Validation mirrors the outcome_logs checks in
 * 0001_init.sql, so the database never has to reject what the form let through:
 * orders_total > 0, no negatives, delivered + returned ≤ orders_total, end ≥ start.
 */

type V = Messages["outcome"]["validation"];

/** What the inputs hold: numbers stay text until submit, so typing "1 2" or "" is not lost. */
export interface OutcomeFormValues {
  product_id: string;
  wilaya_id: number | null;
  period_start: string;
  period_end: string;
  orders_total: string;
  delivered: string;
  returned: string;
  sell_price_da: string;
  buy_price_da: string;
  ad_spend_da: string;
  delivery_fee_da: string;
  return_fee_da: string;
  channel: Channel | "";
}

/** "1 200" → "1200"; spaces are how sellers group thousands. */
const clean = (s: string) => s.replace(/[\s  ]/g, "");

/** A whole number ≥ 0 typed as text. Empty is `emptyAs` (null for optional amounts). */
function count(v: V, emptyAs: number | null) {
  return z
    .string()
    .transform(clean)
    .superRefine((s, ctx) => {
      if (s === "") return;
      if (s.startsWith("-")) ctx.addIssue({ code: "custom", message: v.notNegative });
      else if (!/^\d+$/.test(s)) ctx.addIssue({ code: "custom", message: v.wholeNumber });
    })
    .transform((s) => (s === "" ? emptyAs : Number(s)));
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const outcomeSchema = (v: V) =>
  z
    .object({
      product_id: z.string().min(1, { error: v.productRequired }),
      wilaya_id: z
        .number()
        .int()
        .positive()
        .nullable()
        .refine((id) => id !== null, { error: v.wilayaRequired }),
      period_start: z.string().regex(DATE, { error: v.dateRequired }),
      period_end: z.string().regex(DATE, { error: v.dateRequired }),
      orders_total: z
        .string()
        .transform(clean)
        .superRefine((s, ctx) => {
          if (s === "") ctx.addIssue({ code: "custom", message: v.ordersRequired });
          else if (s.startsWith("-")) ctx.addIssue({ code: "custom", message: v.notNegative });
          else if (!/^\d+$/.test(s)) ctx.addIssue({ code: "custom", message: v.wholeNumber });
          else if (Number(s) <= 0) ctx.addIssue({ code: "custom", message: v.ordersPositive });
        })
        .transform(Number),
      delivered: count(v, 0),
      returned: count(v, 0),
      sell_price_da: count(v, null),
      buy_price_da: count(v, null),
      ad_spend_da: count(v, null),
      delivery_fee_da: count(v, null),
      return_fee_da: count(v, null),
      channel: z.union([z.enum(CHANNELS), z.literal("")]),
    })
    .superRefine((o, ctx) => {
      if ((o.delivered ?? 0) + (o.returned ?? 0) > o.orders_total) {
        ctx.addIssue({ code: "custom", path: ["returned"], message: v.tooMany });
      }
      if (o.period_end < o.period_start) {
        ctx.addIssue({ code: "custom", path: ["period_end"], message: v.endBeforeStart });
      }
    })
    .transform((o): OutcomeInput => ({
      product_id: o.product_id,
      wilaya_id: o.wilaya_id as number,
      period_start: o.period_start,
      period_end: o.period_end,
      orders_total: o.orders_total,
      delivered: o.delivered ?? 0,
      returned: o.returned ?? 0,
      sell_price_da: o.sell_price_da,
      buy_price_da: o.buy_price_da,
      ad_spend_da: o.ad_spend_da,
      delivery_fee_da: o.delivery_fee_da,
      return_fee_da: o.return_fee_da,
      channel: o.channel === "" ? null : o.channel,
    }));

/** Today and 6 days before, as YYYY-MM-DD in local time: the form's default "last 7 days". */
export function lastSevenDays(now = new Date()): { start: string; end: string } {
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const start = new Date(now);
  start.setDate(now.getDate() - 6);
  return { start: iso(start), end: iso(now) };
}

export function emptyOutcomeValues(
  productId: string,
  wilayaId: number | null,
  now = new Date(),
): OutcomeFormValues {
  const { start, end } = lastSevenDays(now);
  return {
    product_id: productId,
    wilaya_id: wilayaId,
    period_start: start,
    period_end: end,
    orders_total: "",
    delivered: "",
    returned: "",
    sell_price_da: "",
    buy_price_da: "",
    ad_spend_da: "",
    delivery_fee_da: "",
    return_fee_da: "",
    channel: "",
  };
}

/**
 * The live "Delivered rate" preview: delivered ÷ orders while the two numbers make sense,
 * null otherwise (nothing typed yet, or more delivered than ordered).
 */
export function deliveredRatePreview(ordersTotal: string, delivered: string): number | null {
  const orders = Number(clean(ordersTotal));
  const done = Number(clean(delivered));
  if (clean(ordersTotal) === "" || clean(delivered) === "") return null;
  if (!Number.isInteger(orders) || !Number.isInteger(done)) return null;
  if (orders <= 0 || done < 0 || done > orders) return null;
  return done / orders;
}

/** An existing log as form text, for "Edit". */
export function outcomeValuesFromLog(log: OutcomeLog): OutcomeFormValues {
  const text = (n: number | null) => (n === null ? "" : String(n));
  return {
    product_id: log.product_id,
    wilaya_id: log.wilaya_id,
    period_start: log.period_start,
    period_end: log.period_end,
    orders_total: String(log.orders_total),
    delivered: String(log.delivered),
    returned: String(log.returned),
    sell_price_da: text(log.sell_price_da),
    buy_price_da: text(log.buy_price_da),
    ad_spend_da: text(log.ad_spend_da),
    delivery_fee_da: text(log.delivery_fee_da),
    return_fee_da: text(log.return_fee_da),
    channel: log.channel ?? "",
  };
}
