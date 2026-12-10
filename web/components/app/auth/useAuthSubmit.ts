"use client";

import { useState } from "react";
import { AuthFailure, type AuthErrorCode } from "@/lib/data/auth";

/**
 * Runs an auth call and keeps its failure as a code (the form shows it in plain words).
 * Returns true when the call succeeded.
 */
export function useAuthSubmit() {
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const run = async (action: () => Promise<void>): Promise<boolean> => {
    setError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(cause instanceof AuthFailure ? cause.code : "unknown");
      return false;
    }
  };
  return { error, setError, run };
}
