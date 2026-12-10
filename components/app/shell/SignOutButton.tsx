"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import { signOut } from "@/lib/data/session";

/** Signs out, drops every cached query, and goes to the sign-in page. */
export function SignOutButton({
  collapsed = false,
  onLight = false,
}: {
  collapsed?: boolean;
  /** On a white card (Settings) instead of the navy sidebar. */
  onLight?: boolean;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const client = useQueryClient();
  const [pending, setPending] = useState(false);

  const onClick = async () => {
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

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={collapsed ? t.profile.signOut : undefined}
      title={collapsed ? t.profile.signOut : undefined}
      className={cn(
        "inline-flex h-10 items-center gap-3 rounded-full px-3 text-sm font-bold transition disabled:opacity-60",
        onLight
          ? "border border-navy/15 px-4 text-navy hover:border-red-600/50 hover:text-red-700"
          : "text-white/80 hover:bg-white/10 hover:text-white",
        collapsed && "justify-center px-0",
      )}
    >
      <LogOut className="size-[18px] shrink-0 rtl:rotate-180" aria-hidden />
      {collapsed ? null : t.profile.signOut}
    </button>
  );
}
