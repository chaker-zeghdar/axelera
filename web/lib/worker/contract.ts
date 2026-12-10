/**
 * The worker API contract (SUPABASE_WORKFLOW.md §5) as zod schemas. The route handler
 * validates request bodies with them; the browser uses the inferred types.
 */
import { z } from "zod";
import { AD_LANGUAGES, AD_TONES, SOURCES, SUPPLIER_SITES } from "@/lib/types";

const searchId = z.number().int().positive();

export const workerBodies = {
  search: z.object({ search_id: searchId }),
  stores: z.object({ search_id: searchId, country: z.string().trim().toLowerCase().length(2) }),
  suppliers: z.object({ search_id: searchId, sites: z.array(z.enum(SUPPLIER_SITES)).min(1) }),
  "supplier-details": z.object({ product_url: z.url() }),
  "products/from-search": z.object({
    search_id: searchId,
    name: z.string().trim().min(2).max(120),
    category_id: z.number().int().positive(),
  }),
  "ad-kit": z.object({
    product_id: z.uuid(),
    language: z.enum(AD_LANGUAGES),
    tone: z.enum(AD_TONES),
  }),
  "scores/refresh": z.object({ product_id: z.uuid().optional() }),
  "index-jobs": z.object({
    source: z.enum(SOURCES),
    keywords: z.array(z.string().trim().min(1)).max(20),
    hashtags: z.array(z.string().trim().min(1)).max(20),
    profiles: z.array(z.string().trim().min(1)).max(20),
    country: z.string().trim().max(3).nullable(),
    per_source: z.number().int().min(1).max(500),
  }),
} as const;

export type WorkerPath = keyof typeof workerBodies;
export type WorkerBody<P extends WorkerPath> = z.infer<(typeof workerBodies)[P]>;

export const WORKER_PATHS = Object.keys(workerBodies) as WorkerPath[];

export function isWorkerPath(path: string): path is WorkerPath {
  return Object.hasOwn(workerBodies, path);
}

/** Error body every worker route returns: `{ error, message }` in plain words. */
export interface WorkerErrorBody {
  error: string;
  message: string;
}

/** Plain-words fallbacks when the worker sends no message (status codes from §5). */
export const WORKER_ERROR_MESSAGES: Record<number, string> = {
  400: "That request was not valid.",
  401: "Your session has expired. Please sign in again.",
  402: "Monthly limit reached.",
  404: "Not found, or not yours.",
  429: "Too many requests. Please wait a moment and try again.",
  502: "The provider did not answer. Please try again.",
};
