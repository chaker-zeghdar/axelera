"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useViewer } from "@/hooks/useViewer";

const STORAGE_KEY = "axl-wilaya";

interface WilayaContextValue {
  /** The wilaya scores are shown for; null = all of Algeria. */
  wilayaId: number | null;
  /** False until we know the user's choice or home wilaya (avoids fetching twice). */
  ready: boolean;
  setWilayaId: (id: number | null) => void;
}

const WilayaContext = createContext<WilayaContextValue | null>(null);

/** Parses the saved choice: undefined = nothing saved, null = "all of Algeria". */
function parseSaved(raw: string | null): number | null | undefined {
  if (raw === null) return undefined;
  if (raw === "all") return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/**
 * The top bar's wilaya selector, shared by every page. Defaults to the profile's home
 * wilaya; a manual choice is remembered on this device.
 */
export function WilayaProvider({ children }: { children: ReactNode }) {
  const viewer = useViewer();
  const saved = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(STORAGE_KEY),
    () => "server",
  );
  const [override, setOverride] = useState<number | null | undefined>(undefined);

  const fromStorage = saved === "server" ? undefined : parseSaved(saved);
  const home = viewer.data?.profile.home_wilaya_id;
  const resolved =
    override !== undefined ? override : fromStorage !== undefined ? fromStorage : home;
  const ready =
    saved !== "server" &&
    (override !== undefined || fromStorage !== undefined || !viewer.isPending);

  const setWilayaId = useCallback((id: number | null) => {
    setOverride(id);
    window.localStorage.setItem(STORAGE_KEY, id === null ? "all" : String(id));
  }, []);

  const value = useMemo<WilayaContextValue>(
    () => ({ wilayaId: resolved ?? null, ready, setWilayaId }),
    [resolved, ready, setWilayaId],
  );
  return <WilayaContext.Provider value={value}>{children}</WilayaContext.Provider>;
}

export function useWilaya(): WilayaContextValue {
  const value = useContext(WilayaContext);
  if (!value) throw new Error("useWilaya must be used inside <WilayaProvider>.");
  return value;
}
