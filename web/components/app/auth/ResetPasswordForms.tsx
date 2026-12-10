"use client";

import { MailCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Field, FormNotice, PasswordField } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { requestPasswordReset, updatePassword } from "@/lib/data/auth";
import { isDemoMode } from "@/lib/env";
import {
  newPasswordSchema,
  PASSWORD_MIN,
  resetRequestSchema,
  type NewPasswordValues,
  type ResetRequestValues,
} from "@/lib/forms/authSchemas";
import { zodResolver } from "@/lib/forms/zodResolver";
import { AuthSplit, AuthSwitch } from "./AuthSplit";
import { useAuthSubmit } from "./useAuthSubmit";

/** Step 1: ask for a reset link by email. */
export function ResetRequestForm() {
  const { t } = useLocale();
  const linkExpired = useSearchParams().get("error") === "link";
  const { error, run } = useAuthSubmit();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const resolver = useMemo(() => zodResolver(resetRequestSchema(t.auth.validation)), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetRequestValues>({ resolver, defaultValues: { email: "" } });

  const onSubmit = handleSubmit(async ({ email }) => {
    if (await run(() => requestPasswordReset(email))) setSentTo(email);
  });

  const back = <AuthSwitch href="/login" link={t.auth.reset.backToLogin} />;

  if (sentTo) {
    return (
      <AuthSplit title={t.auth.reset.sentTitle}>
        <div className="flex flex-col items-start gap-5" role="status">
          <span className="grid size-14 place-items-center rounded-full bg-light text-primary">
            <MailCheck className="size-7" aria-hidden />
          </span>
          <p className="text-[15px] text-navy/80">{t.auth.reset.sentBody(sentTo)}</p>
          {isDemoMode ? <FormNotice tone="info">{t.auth.demoMailHint}</FormNotice> : null}
        </div>
        {back}
      </AuthSplit>
    );
  }

  return (
    <AuthSplit title={t.auth.reset.title} subtitle={t.auth.reset.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {linkExpired && !error ? <FormNotice tone="error">{t.auth.linkError}</FormNotice> : null}
        {error ? <FormNotice tone="error">{t.auth.errors[error]}</FormNotice> : null}
        <Field
          label={t.auth.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          placeholder={t.auth.emailPlaceholder}
          error={errors.email?.message}
          {...register("email")}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? t.auth.reset.pending : t.auth.reset.submit}
        </Button>
      </form>
      {back}
    </AuthSplit>
  );
}

/** Step 2: the email link signed the user in (via /auth/callback); set the new password. */
export function NewPasswordForm() {
  const { t } = useLocale();
  const router = useRouter();
  const { error, run } = useAuthSubmit();
  const resolver = useMemo(() => zodResolver(newPasswordSchema(t.auth.validation)), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({ resolver, defaultValues: { password: "", confirm: "" } });

  const onSubmit = handleSubmit(async ({ password }) => {
    if (await run(() => updatePassword(password))) {
      toast.success(t.auth.newPassword.done);
      router.replace("/app");
    }
  });

  return (
    <AuthSplit title={t.auth.newPassword.title} subtitle={t.auth.newPassword.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {error ? <FormNotice tone="error">{t.auth.errors[error]}</FormNotice> : null}
        <PasswordField
          label={t.auth.newPasswordLabel}
          autoComplete="new-password"
          hint={t.auth.passwordHint(PASSWORD_MIN)}
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordField
          label={t.auth.confirmPassword}
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? t.auth.newPassword.pending : t.auth.newPassword.submit}
        </Button>
      </form>
      {error === "session_missing" ? (
        <AuthSwitch href="/reset-password" link={t.auth.reset.submit} />
      ) : null}
    </AuthSplit>
  );
}
