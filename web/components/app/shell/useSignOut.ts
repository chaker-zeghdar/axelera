"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { signOut } from "@/lib/data/session";

/** Signs out, drops every cached query, and goes to the sign-in page. */
export function useSignOut(): { pending: boolean; run: () => Promise<void> } {
  const { t } = useLocale();
  const router = useRouter();
  const client = useQueryClient();
  const [pending, setPending] = useState(false);

  const run = async () => {
    setPending(true);
    try {
      await signOut();
      client.clear();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t.auth.errors.unknown);
      setPending(false);
    }
  };

  return { pending, run };
}
