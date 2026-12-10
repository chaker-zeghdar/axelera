"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CategoryChips } from "@/components/app/CategoryChips";
import { ErrorState } from "@/components/app/ErrorState";
import { Field, FormNotice } from "@/components/app/forms/Field";
import { Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { LanguageSwitch } from "@/components/app/shell/LanguageSwitch";
import { WilayaList } from "@/components/app/WilayaList";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { qk } from "@/hooks/queryKeys";
import { useCategories, useWilayas } from "@/hooks/useReference";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import { updateProfile } from "@/lib/data/session";
import {
  onboardingSchema,
  type OnboardingInput,
  type OnboardingValues,
} from "@/lib/forms/authSchemas";
import { zodResolver } from "@/lib/forms/zodResolver";
import { appBlurIn } from "@/lib/motion";

const STEPS = [["full_name"], ["home_wilaya_id"], ["category_ids"]] as const;
const TOTAL = STEPS.length;

function ProgressDots({ step, label }: { step: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-2" aria-hidden>
        {STEPS.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-2 rounded-full transition-all duration-300 ease-brand",
              i === step ? "w-8 bg-deep" : i < step ? "w-2 bg-primary" : "w-2 bg-navy/15",
            )}
          />
        ))}
      </div>
      <span className="text-sm font-bold text-navy/70">{label}</span>
    </div>
  );
}

/** Three steps: name + language → home wilaya → categories. Saves the profile at the end. */
export function OnboardingFlow() {
  const { t, dir, language } = useLocale();
  const router = useRouter();
  const client = useQueryClient();
  const viewer = useViewer();
  const wilayas = useWilayas();
  const categories = useCategories();
  const [step, setStep] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const resolver = useMemo(() => zodResolver(onboardingSchema(t.onboarding)), [t]);
  const {
    register,
    control,
    handleSubmit,
    trigger,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput, unknown, OnboardingValues>({
    resolver,
    defaultValues: { full_name: "", home_wilaya_id: null, category_ids: [] },
  });

  // Prefill from the profile once it arrives (a seller may come back to finish).
  const profile = viewer.data?.profile;
  useEffect(() => {
    if (!profile) return;
    reset({
      full_name: profile.full_name ?? "",
      home_wilaya_id: profile.home_wilaya_id,
      category_ids: profile.category_ids,
    });
  }, [profile, reset]);

  // Move focus to the new step's heading (not on first render).
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [step]);

  const next = async () => {
    if (await trigger([...STEPS[step]])) {
      moved.current = true;
      setStep((s) => Math.min(TOTAL - 1, s + 1));
    }
  };
  const back = () => {
    moved.current = true;
    setStep((s) => Math.max(0, s - 1));
  };

  const onSubmit = handleSubmit(async (values) => {
    setSaveFailed(false);
    try {
      const saved = await updateProfile({
        full_name: values.full_name,
        language,
        home_wilaya_id: values.home_wilaya_id,
        category_ids: values.category_ids,
        onboarded: true,
      });
      client.setQueryData(qk.viewer, viewer.data ? { ...viewer.data, profile: saved } : undefined);
      await client.invalidateQueries({ queryKey: qk.viewer });
      toast.success(t.onboarding.saved);
      router.replace("/app");
      router.refresh();
    } catch {
      setSaveFailed(true);
    }
  });

  const loading = viewer.isPending || wilayas.isPending || categories.isPending;
  const failed = viewer.isError || wilayas.isError || categories.isError;
  const retry = () => {
    void viewer.refetch();
    void wilayas.refetch();
    void categories.refetch();
  };

  const titles = [t.onboarding.name, t.onboarding.wilaya, t.onboarding.categories] as const;
  const current = titles[step];
  const isLast = step === TOTAL - 1;

  return (
    <div dir={dir} className="min-h-dvh bg-light/60">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <Logo size={26} />
        <LanguageSwitch className="w-40" />
      </header>

      <main id="main" className="mx-auto max-w-3xl px-5 pb-16 sm:px-8">
        <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-deep">
            {t.onboarding.title}
          </p>

          {loading ? (
            <div
              className="mt-6 flex flex-col gap-4"
              aria-busy="true"
              aria-label={t.common.loading}
            >
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-2/3" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="mt-4 h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : failed ? (
            <div className="mt-6">
              <ErrorState onRetry={retry} />
            </div>
          ) : (
            <form
              noValidate
              className="mt-4"
              onSubmit={(event) => {
                // Enter on an earlier step moves on instead of submitting everything.
                if (!isLast) {
                  event.preventDefault();
                  void next();
                  return;
                }
                void onSubmit(event);
              }}
            >
              <ProgressDots step={step} label={t.onboarding.stepOf(step + 1, TOTAL)} />

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  variants={appBlurIn}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className="mt-6"
                >
                  <h1
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-[26px] font-bold leading-tight text-navy outline-none sm:text-[30px]"
                  >
                    {current.title}
                  </h1>
                  <p className="mt-2 text-[15px] text-navy/70">{current.subtitle}</p>

                  <div className="mt-8">
                    {step === 0 ? (
                      <div className="flex flex-col gap-6">
                        <Field
                          label={t.onboarding.name.label}
                          autoComplete="given-name"
                          placeholder={t.onboarding.name.placeholder}
                          error={errors.full_name?.message}
                          {...register("full_name")}
                        />
                        <div>
                          <p className="mb-1.5 text-sm font-bold text-navy">
                            {t.onboarding.name.language}
                          </p>
                          <LanguageSwitch className="max-w-xs" />
                        </div>
                      </div>
                    ) : null}

                    {step === 1 ? (
                      <Controller
                        control={control}
                        name="home_wilaya_id"
                        render={({ field, fieldState }) => (
                          <WilayaList
                            wilayas={wilayas.data ?? []}
                            value={field.value}
                            onChange={field.onChange}
                            label={t.onboarding.wilaya.label}
                            filterLabel={t.onboarding.wilaya.filter}
                            noMatch={t.onboarding.wilaya.noMatch}
                            error={fieldState.error?.message}
                          />
                        )}
                      />
                    ) : null}

                    {step === 2 ? (
                      <Controller
                        control={control}
                        name="category_ids"
                        render={({ field, fieldState }) => (
                          <div>
                            <CategoryChips
                              categories={categories.data ?? []}
                              value={field.value}
                              onChange={field.onChange}
                              label={t.onboarding.categories.label}
                              describedBy={fieldState.error ? "onb-cat-error" : undefined}
                            />
                            <p className="mt-3 text-sm text-navy/70" aria-live="polite">
                              {t.onboarding.categories.selected(field.value.length)}
                            </p>
                            {fieldState.error ? (
                              <p
                                id="onb-cat-error"
                                role="alert"
                                className="mt-2 text-sm font-bold text-red-700"
                              >
                                {fieldState.error.message}
                              </p>
                            ) : null}
                          </div>
                        )}
                      />
                    ) : null}
                  </div>
                </motion.div>
              </AnimatePresence>

              {saveFailed ? (
                <div className="mt-6">
                  <FormNotice tone="error">{t.onboarding.saveError}</FormNotice>
                </div>
              ) : null}

              <div className="mt-10 flex items-center justify-between gap-3">
                {step > 0 ? (
                  <Button type="button" variant="soft" onClick={back}>
                    <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                    {t.onboarding.back}
                  </Button>
                ) : (
                  <span />
                )}
                {isLast ? (
                  <Button type="submit" variant="primary" disabled={isSubmitting}>
                    {isSubmitting ? t.onboarding.saving : t.onboarding.finish}
                  </Button>
                ) : (
                  <Button type="button" variant="primary" onClick={next}>
                    {t.onboarding.next}
                    <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                  </Button>
                )}
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
