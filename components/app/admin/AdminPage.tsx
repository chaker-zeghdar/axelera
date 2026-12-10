"use client";

import { Check, CircleAlert, Clock, Loader2, RefreshCw, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { Field, inputClasses } from "@/components/app/forms/Field";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ListSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Modal } from "@/components/app/ui/Drawer";
import { Segmented } from "@/components/app/ui/Segmented";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import {
  useCostsThisMonth,
  useCreateIndexJob,
  useIndexJobs,
  useProfileNames,
  useRefreshScores,
} from "@/hooks/useAdmin";
import { useWilayas } from "@/hooks/useReference";
import { useLocalSuppliers, useReviewSupplier } from "@/hooks/useSuppliers";
import { cn } from "@/lib/cn";
import { providerLabel, type CostLine } from "@/lib/data/usage";
import { formatDate, formatDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import {
  emptyIndexJobValues,
  indexJobSchema,
  type IndexJobFormValues,
} from "@/lib/forms/indexJobSchema";
import { zodResolver } from "@/lib/forms/zodResolver";
import { formatUsdCost } from "@/lib/money";
import type { IndexJob, LocalSupplier, Provider, Source } from "@/lib/types";
import type { WorkerBody } from "@/lib/worker/contract";

const CARD = "rounded-[28px] bg-white p-4 shadow-soft sm:p-6";
const TH = "border-b border-navy/10 px-3 pb-2.5 font-bold";
const TD = "border-b border-navy/[0.06] px-3 py-2.5";

/** Admin (prompt §5.10). The route renders this only for role = 'admin'; RLS guards the data. */
export function AdminPage() {
  const { t } = useLocale();
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-2xl text-sm text-navy/75">{t.admin.intro}</p>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <IndexJobForm />
        <div className="flex flex-col gap-6">
          <RecomputeScores />
          <SupplierReview />
        </div>
      </div>
      <IndexJobsTable />
      <Costs />
    </div>
  );
}

// ---------------------------------------------------------------- Index jobs

function IndexJobForm() {
  const { t } = useLocale();
  const j = t.admin.jobs;
  const create = useCreateIndexJob();
  const resolver = useMemo(() => zodResolver(indexJobSchema(j.validation)), [j]);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<IndexJobFormValues, unknown, WorkerBody<"index-jobs">>({
    resolver,
    defaultValues: emptyIndexJobValues,
    mode: "onTouched",
  });
  const source = useWatch({ control, name: "source" });

  const onSubmit = handleSubmit((input) =>
    create.mutate(input, {
      onSuccess: (job) => {
        toast.success(j.started(job.id));
        reset({ ...emptyIndexJobValues, source: input.source });
      },
      onError: (e) => toast.error(e.message),
    }),
  );

  const area = (name: "keywords" | "hashtags" | "profiles", label: string) => (
    <div>
      <label htmlFor={`job-${name}`} className="mb-1.5 block text-sm font-bold text-navy">
        {label}
      </label>
      <textarea
        id={`job-${name}`}
        rows={2}
        dir="auto"
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={`job-${name}-hint`}
        className={cn(inputClasses, "h-auto py-3")}
        {...register(name)}
      />
      {errors[name]?.message ? (
        <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
          {errors[name].message}
        </p>
      ) : (
        <p id={`job-${name}-hint`} className="mt-1.5 text-xs text-navy/65">
          {j.listHint}
        </p>
      )}
    </div>
  );

  return (
    <section aria-labelledby="job-form-title" className={CARD}>
      <h2 id="job-form-title" className="text-xl font-bold text-navy">
        {j.title}
      </h2>
      <p className="mt-1 text-sm text-navy/70">{j.intro}</p>
      <form onSubmit={onSubmit} noValidate className="mt-5 flex flex-col gap-5">
        <div>
          <p className="mb-1.5 text-sm font-bold text-navy">{j.source}</p>
          <Controller
            control={control}
            name="source"
            render={({ field }) => (
              <Segmented<Source>
                label={j.source}
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "tiktok", label: j.sources.tiktok },
                  { value: "meta", label: j.sources.meta },
                ]}
              />
            )}
          />
        </div>
        {area("keywords", j.keywords)}
        {source === "tiktok" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {area("hashtags", j.hashtags)}
            {area("profiles", j.profiles)}
          </div>
        ) : (
          <Field
            label={j.country}
            dir="ltr"
            autoComplete="off"
            maxLength={3}
            hint={j.countryHint}
            error={errors.country?.message}
            className="max-w-48"
            {...register("country")}
          />
        )}
        <Field
          label={j.perSource}
          inputMode="numeric"
          autoComplete="off"
          hint={j.perSourceHint}
          error={errors.per_source?.message}
          className="max-w-48"
          {...register("per_source")}
        />
        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="sm" disabled={create.isPending}>
            {create.isPending ? j.submitting : j.submit}
          </Button>
        </div>
      </form>
    </section>
  );
}

function JobStatus({ status }: { status: IndexJob["status"] }) {
  const { t } = useLocale();
  const Icon = { queued: Clock, running: Loader2, done: Check, failed: CircleAlert }[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap",
        status === "queued" && "bg-slate-100 text-slate-700",
        status === "running" && "bg-light text-deep",
        status === "done" && "border-[1.5px] border-deep text-deep",
        status === "failed" && "bg-red-50 text-red-800",
      )}
    >
      <Icon
        className={cn("size-3.5", status === "running" && "motion-safe:animate-spin")}
        aria-hidden
      />
      {t.admin.jobs.status[status]}
    </span>
  );
}

function jobTerms(job: IndexJob): string {
  return [
    ...job.keywords,
    ...job.hashtags.map((h) => `#${h}`),
    ...job.profiles.map((p) => `@${p}`),
    ...(job.country ? [job.country] : []),
  ].join(", ");
}

function IndexJobsTable() {
  const { t, localeTag } = useLocale();
  const j = t.admin.jobs;
  const jobs = useIndexJobs(true);

  let body;
  if (jobs.isPending) body = <ListSkeleton rows={3} />;
  else if (jobs.isError)
    body = <ErrorState onRetry={() => void jobs.refetch()} message={jobs.error.message} />;
  else if (jobs.data.length === 0) body = <EmptyState compact title={j.empty} />;
  else
    body = (
      <>
        <ul className="flex flex-col gap-3 md:hidden">
          {jobs.data.map((job) => (
            <li key={job.id} className="rounded-[20px] border border-navy/[0.08] p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-navy">
                  #{job.id} · {j.sources[job.source]}
                </p>
                <JobStatus status={job.status} />
              </div>
              <p dir="auto" className="mt-1 text-start text-navy/75">
                {jobTerms(job)}
              </p>
              <p className="mt-1 text-xs text-navy/65">
                {j.table.found} {job.found} · {j.table.added} {job.added} · {j.table.skipped}{" "}
                {job.skipped} · {formatDateTime(job.created_at, localeTag)}
              </p>
              {job.error ? (
                <p dir="auto" className="mt-1 text-start text-xs font-bold text-red-700">
                  {job.error}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="relative hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <caption className="sr-only">{j.table.caption}</caption>
            <thead>
              <tr className="text-navy/70">
                <th scope="col" className={cn(TH, "text-start")}>
                  {j.table.id}
                </th>
                <th scope="col" className={cn(TH, "text-start")}>
                  {j.table.source}
                </th>
                <th scope="col" className={cn(TH, "text-start")}>
                  {j.table.terms}
                </th>
                <th scope="col" className={cn(TH, "text-start")}>
                  {j.table.status}
                </th>
                <th scope="col" className={cn(TH, "text-end")}>
                  {j.table.found}
                </th>
                <th scope="col" className={cn(TH, "text-end")}>
                  {j.table.added}
                </th>
                <th scope="col" className={cn(TH, "text-end")}>
                  {j.table.skipped}
                </th>
                <th scope="col" className={cn(TH, "text-end")}>
                  {j.table.created}
                </th>
              </tr>
            </thead>
            <tbody className="text-navy">
              {jobs.data.map((job) => (
                <tr key={job.id}>
                  <th scope="row" className={cn(TD, "text-start font-bold tabular-nums")}>
                    {job.id}
                  </th>
                  <td className={cn(TD, "whitespace-nowrap")}>{j.sources[job.source]}</td>
                  <td className={cn(TD, "max-w-72")}>
                    <p dir="auto" className="truncate text-start" title={jobTerms(job)}>
                      {jobTerms(job)}
                    </p>
                    {job.error ? (
                      <p dir="auto" className="text-start text-xs font-bold text-red-700">
                        {job.error}
                      </p>
                    ) : null}
                  </td>
                  <td className={TD}>
                    <JobStatus status={job.status} />
                  </td>
                  <td className={cn(TD, "text-end tabular-nums")}>{job.found}</td>
                  <td className={cn(TD, "text-end tabular-nums")}>{job.added}</td>
                  <td className={cn(TD, "text-end tabular-nums")}>{job.skipped}</td>
                  <td className={cn(TD, "text-end whitespace-nowrap text-navy/75")}>
                    {formatDateTime(job.created_at, localeTag)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );

  return (
    <section aria-labelledby="jobs-title" className={CARD}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="jobs-title" className="text-xl font-bold text-navy">
          {j.table.caption}
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy/70">
          <span className="size-2 rounded-full bg-emerald-600" aria-hidden />
          {j.live}
        </span>
      </div>
      <div aria-live="polite">{body}</div>
    </section>
  );
}

// ---------------------------------------------------------------- Scores

function RecomputeScores() {
  const { t } = useLocale();
  const s = t.admin.scores;
  const refresh = useRefreshScores();
  return (
    <section aria-labelledby="scores-title" className={CARD}>
      <h2 id="scores-title" className="text-xl font-bold text-navy">
        {s.title}
      </h2>
      <p className="mt-1 text-sm text-navy/70">{s.intro}</p>
      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          variant="navy"
          size="sm"
          disabled={refresh.isPending}
          onClick={() =>
            refresh.mutate(undefined, {
              onSuccess: (r) => toast.success(s.done(r.updated)),
              onError: (e) => toast.error(e.message),
            })
          }
        >
          <RefreshCw
            className={cn("size-4", refresh.isPending && "motion-safe:animate-spin")}
            aria-hidden
          />
          {refresh.isPending ? s.running : s.button}
        </Button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Supplier review

function SupplierReview() {
  const { t, language, localeTag } = useLocale();
  const r = t.admin.review;
  const pending = useLocalSuppliers({ pendingOnly: true });
  const wilayas = useWilayas();
  const review = useReviewSupplier();
  const [rejecting, setRejecting] = useState<LocalSupplier | null>(null);

  const decide = (supplier: LocalSupplier, approve: boolean) =>
    review.mutate(
      { id: supplier.id, approve },
      {
        onSuccess: () => {
          toast.success(approve ? r.approved(supplier.name) : r.rejected(supplier.name));
          setRejecting(null);
        },
        onError: (e) => toast.error(e.message),
      },
    );

  let body;
  if (pending.isPending) body = <ListSkeleton rows={2} />;
  else if (pending.isError)
    body = <ErrorState onRetry={() => void pending.refetch()} message={pending.error.message} />;
  else if (pending.data.length === 0) body = <EmptyState compact title={r.empty} />;
  else
    body = (
      <ul className="flex flex-col gap-3">
        {pending.data.map((s) => {
          const w = wilayas.data?.find((x) => x.id === s.wilaya_id);
          const place = [s.city, w ? wilayaLabel(w, language) : null].filter(Boolean).join(" · ");
          return (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-navy/[0.08] p-3"
            >
              <div className="min-w-0">
                <p dir="auto" className="text-start font-bold text-navy">
                  {s.name}
                </p>
                <p className="text-xs text-navy/65">
                  {[place, s.phone ?? s.whatsapp, r.addedOn(formatDate(s.created_at, localeTag))]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  aria-label={r.rejectLabel(s.name)}
                  disabled={review.isPending}
                  onClick={() => setRejecting(s)}
                >
                  <X className="size-4" aria-hidden />
                  {r.reject}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  aria-label={r.approveLabel(s.name)}
                  disabled={review.isPending}
                  onClick={() => decide(s, true)}
                >
                  <Check className="size-4" aria-hidden />
                  {r.approve}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    );

  return (
    <section aria-labelledby="review-title" className={CARD}>
      <h2 id="review-title" className="text-xl font-bold text-navy">
        {r.title}
      </h2>
      <p className="mt-1 mb-4 text-sm text-navy/70">{r.intro}</p>
      {body}
      <Modal
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        title={rejecting ? r.rejectLabel(rejecting.name) : r.reject}
        description={r.intro}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="soft" size="sm" onClick={() => setRejecting(null)}>
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="bg-red-700 hover:bg-red-800"
            disabled={review.isPending}
            onClick={() => rejecting && decide(rejecting, false)}
          >
            {r.reject}
          </Button>
        </div>
      </Modal>
    </section>
  );
}

// ---------------------------------------------------------------- Costs

function Costs() {
  const { t } = useLocale();
  const c = t.admin.costs;
  const byProvider = useCostsThisMonth("provider", true);
  const byUser = useCostsThisMonth("user", true);
  const userIds = (byUser.data ?? []).map((l) => l.key).filter((k) => k !== "system");
  const names = useProfileNames(userIds);

  const userLabel = (key: string) =>
    key === "system" ? c.system : (names.data?.[key] ?? c.unnamed);

  return (
    <section aria-labelledby="costs-title" className={CARD}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <h2 id="costs-title" className="text-xl font-bold text-navy">
          {c.title}
        </h2>
        {isDemoMode ? <IllustrativeTag /> : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <CostTable
          title={c.byProvider}
          firstColumn={c.provider}
          query={byProvider}
          label={(key) => providerLabel[key as Provider] ?? key}
        />
        <CostTable title={c.byUser} firstColumn={c.user} query={byUser} label={userLabel} />
      </div>
    </section>
  );
}

function CostTable({
  title,
  firstColumn,
  query,
  label,
}: {
  title: string;
  firstColumn: string;
  query: ReturnType<typeof useCostsThisMonth>;
  label: (key: string) => string;
}) {
  const { t } = useLocale();
  const c = t.admin.costs;
  const lines: CostLine[] = query.data ?? [];
  const total = lines.reduce((s, l) => s + l.costUsd, 0);
  const calls = lines.reduce((s, l) => s + l.calls, 0);

  return (
    <div>
      <h3 className="mb-2 font-bold text-navy">{title}</h3>
      {query.isPending ? (
        <ListSkeleton rows={3} />
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} message={query.error.message} />
      ) : lines.length === 0 ? (
        <EmptyState compact title={c.empty} />
      ) : (
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-navy/70">
              <th scope="col" className={cn(TH, "text-start")}>
                {firstColumn}
              </th>
              <th scope="col" className={cn(TH, "text-end")}>
                {c.calls}
              </th>
              <th scope="col" className={cn(TH, "text-end")}>
                {c.cost}
              </th>
            </tr>
          </thead>
          <tbody className="text-navy">
            {lines.map((l) => (
              <tr key={l.key}>
                <th scope="row" className={cn(TD, "text-start font-bold")}>
                  <bdi>{label(l.key)}</bdi>
                </th>
                <td className={cn(TD, "text-end tabular-nums")}>{l.calls}</td>
                <td className={cn(TD, "text-end tabular-nums")}>
                  <bdi>{formatUsdCost(l.costUsd)}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="text-navy">
              <th scope="row" className="px-3 pt-2.5 text-start font-bold">
                {c.total}
              </th>
              <td className="px-3 pt-2.5 text-end font-bold tabular-nums">{calls}</td>
              <td className="px-3 pt-2.5 text-end font-bold tabular-nums">
                <bdi>{formatUsdCost(total)}</bdi>
              </td>
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}
