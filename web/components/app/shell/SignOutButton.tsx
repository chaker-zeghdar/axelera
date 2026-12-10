"use client";

import { LogOut } from "lucide-react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import { useSignOut } from "./useSignOut";

/** Sign-out button (Settings → Account). The top bar's profile menu has its own item. */
export function SignOutButton({
  collapsed = false,
  onLight = false,
}: {
  collapsed?: boolean;
  /** On a white card (Settings) instead of the navy sidebar. */
  onLight?: boolean;
}) {
  const { t } = useLocale();
  const { pending, run } = useSignOut();

  return (
    <button
      type="button"
      onClick={() => void run()}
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
