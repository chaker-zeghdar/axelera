"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { assertSupabaseConfig, supabaseAnonKey, supabaseUrl } from "@/lib/env";

export type BrowserSupabase = SupabaseClient<Database>;

let client: BrowserSupabase | null = null;

/** The browser Supabase client (anon key + the user's cookie session, so RLS applies). */
export function getSupabaseBrowser(): BrowserSupabase {
  if (client) return client;
  assertSupabaseConfig();
  client = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  return client;
}
