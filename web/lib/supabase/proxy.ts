import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

export interface SessionState {
  /** The response to return (carries refreshed auth cookies). */
  response: NextResponse;
  userId: string | null;
  /** `profiles.onboarded`, or null when signed out or the profile can't be read. */
  onboarded: boolean | null;
}

/**
 * Refreshes the Supabase session cookie and reads who is signed in.
 * `getClaims()` verifies the JWT (signature + expiry), so the result can be trusted.
 */
export async function readSession(request: NextRequest): Promise<SessionState> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const userId = typeof data?.claims.sub === "string" ? data.claims.sub : null;
  if (!userId) return { response, userId: null, onboarded: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded")
    .eq("id", userId)
    .maybeSingle();

  return { response, userId, onboarded: profile?.onboarded ?? null };
}

/** A redirect that keeps the refreshed auth cookies from `from`. */
export function redirectWithCookies(from: NextResponse, url: URL): NextResponse {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}
