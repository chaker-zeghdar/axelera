"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CategoryChips } from "@/components/app/CategoryChips";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { Field } from "@/components/app/forms/Field";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ListSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { LanguageSwitch } from "@/components/app/shell/LanguageSwitch";
import { SignOutButton } from "@/components/app/shell/SignOutButton";
import { SpendBar } from "@/components/app/SpendBar";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useCategories } from "@/hooks/useReference";
import { useMyRecentCalls, useMyUsageThisMonth, useUpdateProfile } from "@/hooks/useSettings";
import { useMonthlySpend } from "@/hooks/useSpend";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import { providerLabel, sumCosts } from "@/lib/data/usage";
import { formatDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import {
  onboardingSchema,
  type OnboardingInput,
  type OnboardingValues,
} from "@/lib/forms/authSchemas";
import { zodResolver } from "@/lib/forms/zodResolver";
import { formatUsdCost } from "@/lib/money";
import type { ApiUsage, Viewer } from "@/lib/types";

const CARD = "rounded-[28px] bg-white p-4 shadow-soft sm:p-6";

/** Settings (prompt §5.9): profile, usage this month, sign out. */
export function SettingsPage() {
  const { t } = useLocale();
  const viewer = useViewer();

  if (viewer.isPending) {
    return (
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Skeleton className="h-[34rem] rounded-[28px]" />
        <Skeleton className="h-[28rem] rounded-[28px]" />
      </div>
    );
  }
  if (viewer.isError || !viewer.data) {
    return <ErrorState onRetry={() => void viewer.refetch()} message={viewer.error?.message} />;
  }
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <div className="flex flex-col gap-6">
        <ProfileCard key={viewer.data.id} viewer={viewer.data} />
        <section aria-labelledby="account-title" className={CARD}>
          <h2 id="account-title" className="text-xl font-bold text-navy">
            {t.settings.account.title}
          </h2>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-navy/70">{t.settings.account.signOutHint}</p>
            <SignOutButton onLight />
          </div>
        </section>
      </div>
      <UsageCard userId={viewer.data.id} />
    </div>
  );
}

function ProfileCard({ viewer }: { viewer: Viewer }) {
  const { t } = useLocale();
  const p = t.settings.profile;
  const categories = useCategories();
  const update = useUpdateProfile();
  const resolver = useMemo(() => zodResolver(onboardingSchema(t.onboarding)), [t]);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<OnboardingInput, unknown, OnboardingValues>({
    resolver,
    defaultValues: {
      full_name: viewer.profile.full_name ?? "",
      home_wilaya_id: viewer.profile.home_wilaya_id,
      category_ids: viewer.profile.category_ids,
    },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => {
        reset({
          full_name: saved.full_name ?? "",
          home_wilaya_id: saved.home_wilaya_id,
          category_ids: saved.category_ids,
        });
        toast.success(p.saved);
      },
      onError: (e) => toast.error(e.message),
    }),
  );

  return (
    <section aria-labelledby="profile-title" className={CARD}>
      <h2 id="profile-title" className="text-xl font-bold text-navy">
        {p.title}
      </h2>
      <p className="mt-1 text-sm text-navy/70">{p.intro}</p>

      <dl className="mt-4 grid gap-3 rounded-[18px] bg-light/60 p-4 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-navy/65">{p.email}</dt>
          <dd dir="ltr" className="truncate text-start font-bold text-navy">
            {viewer.email ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-navy/65">{p.plan}</dt>
          <dd className="font-bold text-navy">
            {t.profile.plan[viewer.profile.plan]}
            {viewer.profile.role === "admin" ? ` · ${t.profile.admin}` : ""}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <p className="mb-1.5 text-sm font-bold text-navy">{p.language}</p>
        <LanguageSwitch className="w-full max-w-xs" />
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-5 flex flex-col gap-5">
        <Field
          label={p.name}
          autoComplete="given-name"
          error={errors.full_name?.message}
          {...register("full_name")}
        />
        <div>
          <Controller
            control={control}
            name="home_wilaya_id"
            render={({ field }) => (
              <WilayaSelect value={field.value} onChange={field.onChange} label={p.wilaya} />
            )}
          />
          {errors.home_wilaya_id?.message ? (
            <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
              {errors.home_wilaya_id.message}
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-navy/70">{p.wilayaHint}</p>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-sm font-bold text-navy">{p.categories}</p>
          {categories.isPending ? (
            <Skeleton className="h-24 rounded-[18px]" />
          ) : (
            <Controller
              control={control}
              name="category_ids"
              render={({ field }) => (
                <CategoryChips
                  categories={categories.data ?? []}
                  value={field.value}
                  onChange={field.onChange}
                  label={p.categories}
                />
              )}
            />
          )}
          {errors.category_ids?.message ? (
            <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
              {errors.category_ids.message}
            </p>
          ) : null}
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="sm" disabled={!isDirty || update.isPending}>
            {update.isPending ? p.saving : p.save}
          </Button>
        </div>
      </form>
    </section>
  );
}

function UsageCard({ userId }: { userId: string }) {
  const { t } = useLocale();
  const u = t.settings.usage;
  const spend = useMonthlySpend();
  const month = useMyUsageThisMonth(userId);
  const recent = useMyRecentCalls(userId);
  const byProvider = sumCosts(month.data ?? [], "provider");

  return (
    <section id="usage" aria-labelledby="usage-title" className={cn(CARD, "scroll-mt-28")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id="usage-title" className="text-xl font-bold text-navy">
          {u.title}
        </h2>
        {isDemoMode ? <IllustrativeTag /> : null}
      </div>
      <p className="mt-1 text-sm text-navy/70">{u.intro}</p>

      <div className="mt-4 rounded-[18px] bg-light/60 p-4">
        {spend.isPending ? (
          <Skeleton className="h-10" />
        ) : spend.isError ? (
          <ErrorState className="py-6" onRetry={() => void spend.refetch()} />
        ) : (
          <SpendBar spentUsd={spend.data.spentUsd} budgetUsd={spend.data.budgetUsd} />
        )}
        <p className="mt-2 text-xs text-navy/65">{u.budgetNote}</p>
      </div>

      <h3 className="mt-6 font-bold text-navy">{u.byProvider}</h3>
      {month.isPending ? (
        <ListSkeleton rows={3} className="mt-3" />
      ) : month.isError ? (
        <ErrorState className="py-6" onRetry={() => void month.refetch()} />
      ) : byProvider.length === 0 ? (
        <EmptyState compact title={u.none} />
      ) : (
        <table className="mt-2 w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{u.byProvider}</caption>
          <thead>
            <tr className="text-navy/70">
              <th scope="col" className={cn(TH, "text-start")}>
                {u.table.provider}
              </th>
              <th scope="col" className={cn(TH, "text-end")}>
                {u.table.calls}
              </th>
              <th scope="col" className={cn(TH, "text-end")}>
                {u.table.cost}
              </th>
            </tr>
          </thead>
          <tbody className="text-navy">
            {byProvider.map((line) => (
              <tr key={line.key}>
                <th scope="row" className={cn(TD, "text-start font-bold")}>
                  {providerLabel[line.key as ApiUsage["provider"]] ?? line.key}
                </th>
                <td className={cn(TD, "text-end tabular-nums")}>{line.calls}</td>
                <td className={cn(TD, "text-end tabular-nums")}>
                  <bdi>{formatUsdCost(line.costUsd)}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 className="mt-6 font-bold text-navy">{u.recent}</h3>
      {recent.isPending ? (
        <ListSkeleton rows={4} className="mt-3" />
      ) : recent.isError ? (
        <ErrorState className="py-6" onRetry={() => void recent.refetch()} />
      ) : recent.data.length === 0 ? (
        <EmptyState compact title={u.recentEmpty} />
      ) : (
        <RecentCalls calls={recent.data} />
      )}
    </section>
  );
}

const TH = "border-b border-navy/10 px-2 pb-2 font-bold";
const TD = "border-b border-navy/[0.06] px-2 py-2.5";

function RecentCalls({ calls }: { calls: ApiUsage[] }) {
  const { t, localeTag } = useLocale();
  const u = t.settings.usage;
  const actionLabel = (a: string) => u.actions[a] ?? a;
  return (
    <>
      {/* Phones: a compact list. */}
      <ul className="mt-2 divide-y divide-navy/[0.06] sm:hidden">
        {calls.map((c) => (
          <li key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
            <div className="min-w-0">
              <p className="font-bold text-navy">{actionLabel(c.action)}</p>
              <p className="text-xs text-navy/65">
                {providerLabel[c.provider]} · {formatDateTime(c.created_at, localeTag)}
              </p>
            </div>
            <span dir="ltr" className="shrink-0 font-bold tabular-nums text-navy">
              {formatUsdCost(Number(c.cost_usd))}
            </span>
          </li>
        ))}
      </ul>
      <div className="relative mt-2 hidden overflow-x-auto sm:block">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{u.table.caption}</caption>
          <thead>
            <tr className="text-navy/70">
              <th scope="col" className={cn(TH, "text-start")}>
                {u.table.date}
              </th>
              <th scope="col" className={cn(TH, "text-start")}>
                {u.table.action}
              </th>
              <th scope="col" className={cn(TH, "text-start")}>
                {u.table.provider}
              </th>
              <th scope="col" className={cn(TH, "text-end")}>
                {u.table.units}
              </th>
              <th scope="col" className={cn(TH, "text-end")}>
                {u.table.cost}
              </th>
            </tr>
          </thead>
          <tbody className="text-navy">
            {calls.map((c) => (
              <tr key={c.id}>
                <td className={cn(TD, "whitespace-nowrap text-navy/75")}>
                  {formatDateTime(c.created_at, localeTag)}
                </td>
                <th scope="row" className={cn(TD, "text-start font-bold")}>
                  {actionLabel(c.action)}
                </th>
                <td className={TD}>{providerLabel[c.provider]}</td>
                <td className={cn(TD, "text-end tabular-nums")}>{c.units ?? "—"}</td>
                <td className={cn(TD, "text-end tabular-nums")}>
                  <bdi>{formatUsdCost(Number(c.cost_usd))}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
