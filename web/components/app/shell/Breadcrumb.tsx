"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface CrumbState {
  crumb: string | null;
  setCrumb: (value: string | null) => void;
}

const CrumbContext = createContext<CrumbState | null>(null);

/** Holds the current inner page's name (a product, a search, a partner) for the top bar. */
export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [crumb, setCrumb] = useState<string | null>(null);
  return <CrumbContext value={{ crumb, setCrumb }}>{children}</CrumbContext>;
}

/** The name an inner page published, or null while it loads. */
export function useCrumb(): string | null {
  return useContext(CrumbContext)?.crumb ?? null;
}

/** Inner pages call this with their name, e.g. the product's. Cleared when the page unmounts. */
export function useBreadcrumb(label: string | null | undefined) {
  const setCrumb = useContext(CrumbContext)?.setCrumb;
  useEffect(() => {
    if (!setCrumb) return;
    setCrumb(label ?? null);
    return () => setCrumb(null);
  }, [label, setCrumb]);
}
