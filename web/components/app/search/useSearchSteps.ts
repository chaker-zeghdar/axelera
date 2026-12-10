"use client";

import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useFrameCount } from "@/hooks/useSearch";
import { isolate } from "@/lib/bidi";
import type { JobStatus, SourceFilter } from "@/lib/types";

/** Labels for the four steps: Uploading → Reading the image → Matching against N → Done. */
export function useSearchSteps(source: SourceFilter): string[] {
  const { t, localeTag } = useLocale();
  const frames = useFrameCount(source);
  const n = frames.data;
  return [
    t.search.steps.uploading,
    t.search.steps.reading,
    n
      ? t.search.steps.matching(isolate(n.toLocaleString(localeTag)))
      : t.search.steps.matchingIndex,
    t.search.steps.done,
  ];
}

/** Which step a search row is on (the upload is already behind it). */
export function stepForStatus(status: JobStatus): number {
  if (status === "queued") return 1;
  if (status === "running") return 2;
  return 4;
}
