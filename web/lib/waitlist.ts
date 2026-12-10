import { z } from "zod";
import { WILAYAS } from "@/content/wilayas";

/** Algerian mobile numbers: 05, 06 or 07 followed by 8 digits. */
export const PHONE_RE = /^0[5-7]\d{8}$/;

/** Strips spaces, dots, dashes and parentheses: "0550 12 34 56" → "0550123456". */
export function normalizePhone(value: string): string {
  return value.replace(/[\s.\-()]/g, "");
}

/** Where a sign-up came from: the general list or the wholesaler list (waitlist.source). */
export const WAITLIST_SOURCES = ["landing", "wholesaler"] as const;
export type WaitlistSource = (typeof WAITLIST_SOURCES)[number];

/** Shared by the form (client) and POST /api/waitlist (server). */
export const waitlistSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "email" })),
  phone: z
    .string()
    .optional()
    .transform((v) => (v ? normalizePhone(v) : ""))
    .refine((v) => v === "" || PHONE_RE.test(v), { error: "phone" }),
  wilaya: z
    .string()
    .optional()
    .transform((v) => (v ?? "").normalize("NFC"))
    .refine((v) => v === "" || WILAYAS.includes(v), { error: "wilaya" }),
  source: z.enum(WAITLIST_SOURCES, { error: "source" }).default("landing"),
  /** Honeypot: humans never see or fill this field. */
  website: z.string().optional(),
});

export type WaitlistInput = z.input<typeof waitlistSchema>;
export type WaitlistEntry = z.output<typeof waitlistSchema>;
export type WaitlistField = "email" | "phone" | "wilaya";

/** Maps zod issues to the first error code per field. */
export function fieldErrors(error: z.ZodError): Partial<Record<WaitlistField, string>> {
  const out: Partial<Record<WaitlistField, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if ((key === "email" || key === "phone" || key === "wilaya") && !out[key]) {
      out[key] = issue.message;
    }
  }
  return out;
}
