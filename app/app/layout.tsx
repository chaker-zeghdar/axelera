import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { ShellSkeleton } from "@/components/app/PageSkeletons";
import { AppProviders } from "@/components/app/providers/AppProviders";
import { AppShell } from "@/components/app/shell/AppShell";
import { LANGUAGE_COOKIE, parseLanguage } from "@/messages";

export const metadata: Metadata = {
  title: "Dashboard · AXELERA",
  robots: { index: false, follow: false },
};

/** Reads the language cookie (request data, so it must sit inside <Suspense>). */
async function Dashboard({ children }: { children: ReactNode }) {
  const cookieLanguage = parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
  return (
    <AppProviders cookieLanguage={cookieLanguage}>
      <AppShell>{children}</AppShell>
    </AppProviders>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Dashboard>{children}</Dashboard>
    </Suspense>
  );
}
