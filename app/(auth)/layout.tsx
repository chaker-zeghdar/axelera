import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { AppProviders } from "@/components/app/providers/AppProviders";
import { LANGUAGE_COOKIE, parseLanguage } from "@/messages";

export const metadata: Metadata = {
  title: "AXELERA",
  robots: { index: false, follow: false },
};

/** Reads the language cookie (request data, so it must sit inside <Suspense>). */
async function AuthProviders({ children }: { children: ReactNode }) {
  const cookieLanguage = parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
  return <AppProviders cookieLanguage={cookieLanguage}>{children}</AppProviders>;
}

/** Sign in, sign up, password reset and onboarding: the dashboard providers, no shell. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <AuthProviders>{children}</AuthProviders>
    </Suspense>
  );
}
