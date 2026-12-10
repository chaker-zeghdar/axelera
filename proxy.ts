import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { hasSupabaseConfig, isDemoMode } from "@/lib/env";
import { readSession, redirectWithCookies } from "@/lib/supabase/proxy";

/**
 * Next 16 renamed `middleware.ts` to `proxy.ts` (same role). It refreshes the Supabase
 * session and guards the dashboard:
 *   /app/*            signed out → /login?next=…   not onboarded → /onboarding
 *   /login, /signup   signed in → /app
 *   /onboarding       signed out → /login           already onboarded → /app
 * In demo mode there is no auth: everything passes through.
 *
 * Pages and route handlers still check the user themselves (RLS does the real work);
 * this only decides where to send people.
 */
export async function proxy(request: NextRequest) {
  if (isDemoMode || !hasSupabaseConfig) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const { response, userId, onboarded } = await readSession(request);
  const to = (path: string) => redirectWithCookies(response, new URL(path, request.url));

  const isApp = pathname === "/app" || pathname.startsWith("/app/");
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isOnboarding = pathname === "/onboarding";

  if (!userId) {
    if (isApp) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname + search);
      return redirectWithCookies(response, login);
    }
    if (isOnboarding) return to("/login");
    return response;
  }

  if (isAuthPage) return to(onboarded === false ? "/onboarding" : "/app");
  if (isApp && onboarded === false) return to("/onboarding");
  if (isOnboarding && onboarded === true) return to("/app");
  return response;
}

export const config = {
  matcher: [
    "/app/:path*",
    "/app",
    "/login",
    "/signup",
    "/onboarding",
    "/reset-password",
    "/reset-password/:path*",
  ],
};
