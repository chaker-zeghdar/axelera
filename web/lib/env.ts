/**
 * Public environment, read once. `NEXT_PUBLIC_*` values are inlined at build time, so they
 * are safe to read in the browser. Server-only values (WORKER_URL, WORKER_SHARED_SECRET)
 * are read in `lib/worker/server.ts`, never here.
 */

/** Demo mode: every data function returns fixtures from `lib/demo`, no Supabase calls. */
export const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const hasSupabaseConfig = supabaseUrl !== "" && supabaseAnonKey !== "";

/** Throws a plain-words error when real mode is on but Supabase isn't configured. */
export function assertSupabaseConfig(): void {
  if (!hasSupabaseConfig) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in web/.env.local, or set NEXT_PUBLIC_DEMO_MODE=true.",
    );
  }
}
