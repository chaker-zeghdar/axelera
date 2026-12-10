"use client";

import { useEffect, useState } from "react";

/**
 * Whether a Supabase session is stored in this browser (for the landing page's
 * "Open dashboard" button). The data layer is loaded lazily so the landing page
 * doesn't ship the Supabase client up front. `null` while unknown.
 */
export function useHasSession(): boolean | null {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    import("@/lib/data/session")
      .then(({ hasSession }) => hasSession())
      .then((value) => alive && setSignedIn(value))
      .catch(() => alive && setSignedIn(false));
    return () => {
      alive = false;
    };
  }, []);

  return signedIn;
}
