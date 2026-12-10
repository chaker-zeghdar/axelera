"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import type { Language } from "@/lib/types";
import { LocaleProvider, useLocale } from "./LocaleProvider";
import { WilayaProvider } from "./WilayaProvider";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

function LocalizedToaster() {
  const { dir } = useLocale();
  return (
    <Toaster
      dir={dir}
      position={dir === "rtl" ? "bottom-left" : "bottom-right"}
      toastOptions={{
        className: "!rounded-[18px] !border-light !font-sans !text-navy !shadow-soft",
      }}
    />
  );
}

/** Everything the dashboard needs around it: data cache, language, wilaya, motion, toasts. */
export function AppProviders({
  cookieLanguage,
  children,
}: {
  cookieLanguage: Language | null;
  children: ReactNode;
}) {
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <LocaleProvider cookieLanguage={cookieLanguage}>
        <WilayaProvider>
          <MotionConfig reducedMotion="user">
            {children}
            <LocalizedToaster />
          </MotionConfig>
        </WilayaProvider>
      </LocaleProvider>
    </QueryClientProvider>
  );
}
