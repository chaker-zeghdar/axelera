/**
 * Shared plumbing for `lib/data/*`: the browser client, error handling and row casts.
 * Data functions run in the browser (React Query calls them), so RLS always applies.
 */
import type { PostgrestError } from "@supabase/supabase-js";
import { getSupabaseBrowser, type BrowserSupabase } from "@/lib/supabase/client";

export { isDemoMode } from "@/lib/env";

export function sb(): BrowserSupabase {
  return getSupabaseBrowser();
}

/** A data error with a plain-words message the UI can show as is. */
export class DataError extends Error {
  constructor(
    message: string,
    readonly code: string | null = null,
  ) {
    super(message);
    this.name = "DataError";
  }
}

function toDataError(error: PostgrestError): DataError {
  // Messages from PostgREST are technical; map the common ones to plain words.
  if (error.code === "42501") return new DataError("You don't have access to this.", error.code);
  if (error.code === "23514") return new DataError("Some values are not allowed. Check the form.", error.code);
  if (error.code === "23505") return new DataError("This already exists.", error.code);
  return new DataError(error.message || "Something went wrong while loading data.", error.code);
}

/**
 * Unwraps a Supabase result. The `T` parameter narrows CHECK-constrained text columns
 * (see lib/types.ts): the database guarantees those values, the generated types can't.
 */
export function rows<T>(result: { data: unknown; error: PostgrestError | null }): T {
  if (result.error) throw toDataError(result.error);
  return result.data as T;
}

/** Same as `rows`, for queries that must return a row. */
export function row<T>(result: { data: unknown; error: PostgrestError | null }, what = "Item"): T {
  const data = rows<T | null>(result);
  if (data === null || data === undefined) throw new DataError(`${what} not found.`, "not_found");
  return data;
}

/** Escapes `%`, `_` and `\` for ilike patterns. */
export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** The signed-in user's id (real mode). Throws if signed out. */
export async function requireUserId(): Promise<string> {
  const { data, error } = await sb().auth.getUser();
  if (error || !data.user) throw new DataError("Please sign in again.", "unauthenticated");
  return data.user.id;
}
