import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { assertSupabaseConfig, supabaseAnonKey, supabaseUrl } from "@/lib/env";

export type ServerSupabase = SupabaseClient<Database>;

/**
 * A Supabase client for Server Components and Route Handlers, bound to the request's
 * cookies. Uses the anon key: RLS applies exactly as in the browser.
 */
export async function getSupabaseServer(): Promise<ServerSupabase> {
  assertSupabaseConfig();
  const cookieStore = await cookies();
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy
          // refreshes the session on every request, so this is safe to ignore.
        }
      },
    },
  });
}
