/**
 * Email + password auth (Supabase Auth). Runs in the browser; the session lives in cookies
 * that @supabase/ssr shares with the proxy and server code.
 *
 * Errors come back as `AuthFailure` with a short code the UI turns into plain words.
 * Demo mode has no accounts: any email and password open the demo dashboard.
 */
import { demoWrite } from "@/lib/demo/store";
import { isDemoMode, sb } from "./core";

export { safeNext } from "@/lib/safeNext";

export const AUTH_ERROR_CODES = [
  "invalid_credentials",
  "email_not_confirmed",
  "user_already_exists",
  "weak_password",
  "same_password",
  "rate_limited",
  "invalid_email",
  "signup_disabled",
  "session_missing",
  "network",
  "unknown",
] as const;
export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export class AuthFailure extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
    this.name = "AuthFailure";
  }
}

/** Maps a Supabase AuthError (code or status) to one of our codes. */
export function authErrorCode(error: { code?: string; status?: number; name?: string }): AuthErrorCode {
  switch (error.code) {
    case "invalid_credentials":
      return "invalid_credentials";
    case "email_not_confirmed":
      return "email_not_confirmed";
    case "user_already_exists":
    case "email_exists":
      return "user_already_exists";
    case "weak_password":
      return "weak_password";
    case "same_password":
      return "same_password";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "rate_limited";
    case "email_address_invalid":
    case "validation_failed":
      return "invalid_email";
    case "signup_disabled":
    case "email_provider_disabled":
      return "signup_disabled";
    case "session_not_found":
    case "session_expired":
    case "refresh_token_not_found":
      return "session_missing";
  }
  if (error.name === "AuthSessionMissingError") return "session_missing";
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "network";
  if (error.status === 429) return "rate_limited";
  return "unknown";
}

function fail(error: { code?: string; status?: number; name?: string }): never {
  throw new AuthFailure(authErrorCode(error));
}

/** Where auth emails send people back to: our callback route, then `next`. */
function callbackUrl(next: string): string {
  const url = new URL("/auth/callback", window.location.origin);
  url.searchParams.set("next", next);
  return url.toString();
}

export async function signIn(email: string, password: string): Promise<void> {
  if (isDemoMode) {
    // No accounts in demo: keep the seeded profile as it is.
    await demoWrite(() => undefined);
    return;
  }
  const { error } = await sb().auth.signInWithPassword({ email, password });
  if (error) fail(error);
}

export interface SignUpResult {
  /** True when Supabase must confirm the email before the first sign-in. */
  needsConfirmation: boolean;
}

export async function signUp(
  email: string,
  password: string,
  language: "fr" | "ar" | "en",
): Promise<SignUpResult> {
  if (isDemoMode) {
    // A "new" demo seller goes through onboarding; the seeded data stays.
    await demoWrite((db) => {
      db.profile = { ...db.profile, onboarded: false, updated_at: new Date().toISOString() };
    });
    return { needsConfirmation: false };
  }
  const { data, error } = await sb().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callbackUrl("/onboarding"), data: { language } },
  });
  if (error) fail(error);
  // With "confirm email" on, Supabase returns a user without a session. It also returns a
  // user with no identities for an address that already exists (to avoid leaking it).
  if (data.user && data.user.identities?.length === 0) throw new AuthFailure("user_already_exists");
  return { needsConfirmation: data.session === null };
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (isDemoMode) {
    await demoWrite(() => undefined);
    return;
  }
  const { error } = await sb().auth.resetPasswordForEmail(email, {
    redirectTo: callbackUrl("/reset-password/new"),
  });
  if (error) fail(error);
}

/** Sets a new password for the signed-in user (after the reset link signed them in). */
export async function updatePassword(password: string): Promise<void> {
  if (isDemoMode) {
    await demoWrite(() => undefined);
    return;
  }
  const { error } = await sb().auth.updateUser({ password });
  if (error) fail(error);
}
