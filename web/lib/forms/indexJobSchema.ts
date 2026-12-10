import { z } from "zod";
import type { WorkerBody } from "@/lib/worker/contract";
import { SOURCES, type Source } from "@/lib/types";
import type { Messages } from "@/messages";

/**
 * Admin "New index job" (prompt §5.10) → POST /index-jobs. Lists are typed as text
 * (commas or new lines). Hashtags and profiles are TikTok only, country is Meta only,
 * like the index_jobs columns; the limits match the worker contract.
 */

type V = Messages["admin"]["jobs"]["validation"];

export interface IndexJobFormValues {
  source: Source;
  keywords: string;
  hashtags: string;
  profiles: string;
  country: string;
  per_source: string;
}

export const emptyIndexJobValues: IndexJobFormValues = {
  source: "tiktok",
  keywords: "",
  hashtags: "",
  profiles: "",
  country: "DZ",
  per_source: "50",
};

/** "a, b\nc" → ["a","b","c"], without a leading # or @, duplicates dropped. */
export function splitList(text: string, strip: "#" | "@" | null = null): string[] {
  const items = text
    .split(/[,\n،]/)
    .map((s) => s.trim())
    .map((s) => (strip && s.startsWith(strip) ? s.slice(1).trim() : s))
    .filter((s) => s.length > 0);
  return [...new Set(items)];
}

const MAX_ITEMS = 20;

export const indexJobSchema = (v: V) =>
  z
    .object({
      source: z.enum(SOURCES),
      keywords: z.string(),
      hashtags: z.string(),
      profiles: z.string(),
      country: z.string().trim().toUpperCase(),
      per_source: z.string().trim(),
    })
    .transform((f) => ({
      source: f.source,
      keywords: splitList(f.keywords),
      hashtags: f.source === "tiktok" ? splitList(f.hashtags, "#") : [],
      profiles: f.source === "tiktok" ? splitList(f.profiles, "@") : [],
      country: f.source === "meta" ? f.country : "",
      per_source: f.per_source,
    }))
    .superRefine((f, ctx) => {
      for (const key of ["keywords", "hashtags", "profiles"] as const) {
        if (f[key].length > MAX_ITEMS)
          ctx.addIssue({ code: "custom", path: [key], message: v.tooMany(MAX_ITEMS) });
      }
      if (f.keywords.length + f.hashtags.length + f.profiles.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["keywords"],
          message: f.source === "tiktok" ? v.termsRequired : v.keywordsRequired,
        });
      }
      if (f.source === "meta" && !/^([A-Z]{2}|ALL)$/.test(f.country)) {
        ctx.addIssue({ code: "custom", path: ["country"], message: v.country });
      }
      const n = Number(f.per_source);
      if (!/^\d+$/.test(f.per_source) || n < 1 || n > 500) {
        ctx.addIssue({ code: "custom", path: ["per_source"], message: v.perSource });
      }
    })
    .transform((f): WorkerBody<"index-jobs"> => ({
      source: f.source,
      keywords: f.keywords,
      hashtags: f.hashtags,
      profiles: f.profiles,
      country: f.source === "meta" ? f.country : null,
      per_source: Number(f.per_source),
    }));
