"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { BudgetBanner } from "@/components/app/BudgetBanner";
import { FormNotice } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StatusSteps } from "@/components/app/StatusSteps";
import { Segmented } from "@/components/app/ui/Segmented";
import { useCreateSearch } from "@/hooks/useSearch";
import { WorkerError } from "@/lib/data/worker";
import { ImageError } from "@/lib/image";
import { appBlurIn, appStagger } from "@/lib/motion";
import { SOURCE_FILTERS, type SourceFilter } from "@/lib/types";
import { DropZone } from "./DropZone";
import { SearchHistory } from "./SearchHistory";
import { useSearchSteps } from "./useSearchSteps";

/** /app/search: drop a photo, pick a source, and the search starts right away. */
export function NewSearch() {
  const { t } = useLocale();
  const router = useRouter();
  const create = useCreateSearch();
  const [source, setSource] = useState<SourceFilter>("all");
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [budgetReached, setBudgetReached] = useState(false);
  const steps = useSearchSteps(source);
  // Keeps the progress on screen until the results page has loaded.
  const [navigating, startNavigation] = useTransition();
  const busy = create.isPending || navigating;

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const onFile = useCallback(
    (file: File) => {
      setProblem(null);
      setBudgetReached(false);
      setPreview(URL.createObjectURL(file));
      create.mutate(
        { file, source },
        {
          onSuccess: (search) => startNavigation(() => router.push(`/app/search/${search.id}`)),
          onError: (error) => {
            setPreview(null);
            if (error instanceof ImageError) {
              setProblem(t.search.imageErrors[error.code]);
            } else if (error instanceof WorkerError && error.isBudgetReached) {
              setBudgetReached(true);
            } else {
              const searchId = (error as Error & { searchId?: number }).searchId;
              // The search row exists: its page explains and offers to run it again.
              if (searchId) router.push(`/app/search/${searchId}`);
              else setProblem(error.message);
            }
          },
        },
      );
    },
    [create, source, router, t],
  );

  return (
    <div className="grid gap-8 xl:grid-cols-[280px_minmax(0,1fr)]">
      <SearchHistory className="order-last xl:order-first" />

      <motion.div
        variants={appStagger}
        initial="hidden"
        animate="visible"
        className="flex min-w-0 flex-col gap-5"
      >
        <motion.div variants={appBlurIn}>
          <h2 className="text-2xl font-bold text-navy">{t.search.newTitle}</h2>
          <p className="mt-1 max-w-2xl text-[15px] text-navy/70">{t.search.intro}</p>
        </motion.div>

        <motion.div variants={appBlurIn} className="flex flex-wrap items-center gap-3">
          <span aria-hidden className="text-sm font-bold text-navy">
            {t.search.source.label}
          </span>
          <Segmented
            label={t.search.source.label}
            value={source}
            onChange={setSource}
            options={SOURCE_FILTERS.map((value) => ({ value, label: t.search.source[value] }))}
          />
        </motion.div>

        {budgetReached ? <BudgetBanner /> : null}
        {problem ? <FormNotice tone="error">{problem}</FormNotice> : null}

        <motion.div variants={appBlurIn} className="relative">
          <DropZone onFile={onFile} disabled={busy} preview={preview} />
          {busy ? (
            <div
              role="status"
              className="absolute inset-0 grid place-items-center rounded-[28px] bg-white/80 backdrop-blur-sm"
            >
              <StatusSteps
                steps={steps}
                current={navigating ? 1 : 0}
                className="rounded-[22px] bg-white p-5 shadow-soft"
              />
            </div>
          ) : null}
        </motion.div>
      </motion.div>
    </div>
  );
}
