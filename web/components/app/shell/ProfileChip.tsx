"use client";

import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Skeleton } from "@/components/app/PageSkeletons";
import { cn } from "@/lib/cn";
import type { Viewer } from "@/lib/types";

/** Initial avatar + name + plan. No photos: we never show fake faces. */
export function ProfileChip({
  viewer,
  collapsed = false,
}: {
  viewer: Viewer | null | undefined;
  collapsed?: boolean;
}) {
  const { t } = useLocale();
  if (!viewer) {
    return (
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full bg-white/10" />
        {!collapsed ? <Skeleton className="h-4 flex-1 bg-white/10" /> : null}
      </div>
    );
  }
  const name = viewer.profile.full_name?.trim() || viewer.email || "—";
  const initial = name.charAt(0).toUpperCase();
  return (
    <div className={cn("flex min-w-0 items-center gap-3", collapsed && "justify-center")}>
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#5BB4F5,#087FD1)] text-sm font-bold text-white"
      >
        {initial}
      </span>
      <span className={cn("min-w-0", collapsed && "sr-only")}>
        <span className="block truncate text-sm font-bold text-white">{name}</span>
        <span className="block truncate text-xs text-white/70">
          {t.profile.plan[viewer.profile.plan]}
          {viewer.profile.role === "admin" ? ` · ${t.profile.admin}` : ""}
        </span>
      </span>
    </div>
  );
}
