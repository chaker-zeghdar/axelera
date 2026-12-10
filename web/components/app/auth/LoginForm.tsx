"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Field, FormNotice, PasswordField } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { qk } from "@/hooks/queryKeys";
import { safeNext, signIn } from "@/lib/data/auth";
import { isDemoMode } from "@/lib/env";
import { loginSchema, type LoginValues } from "@/lib/forms/authSchemas";
import { zodResolver } from "@/lib/forms/zodResolver";
import { AuthSplit, AuthSwitch } from "./AuthSplit";
import { useAuthSubmit } from "./useAuthSubmit";

export function LoginForm() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const client = useQueryClient();
  const { error, run } = useAuthSubmit();
  const resolver = useMemo(() => zodResolver(loginSchema(t.auth.validation)), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver, defaultValues: { email: "", password: "" } });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    if (await run(() => signIn(email, password))) {
      await client.invalidateQueries({ queryKey: qk.viewer });
      // The proxy sends a seller who hasn't finished onboarding there instead.
      router.replace(safeNext(params.get("next")));
      router.refresh();
    }
  });

  return (
    <AuthSplit title={t.auth.login.title} subtitle={t.auth.login.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {isDemoMode ? <FormNotice tone="info">{t.auth.demoHint}</FormNotice> : null}
        {params.get("error") === "link" ? (
          <FormNotice tone="error">{t.auth.linkError}</FormNotice>
        ) : null}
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
        <div>
          <PasswordField
            label={t.auth.password}
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Link
            href="/reset-password"
            className="mt-2 inline-block rounded text-sm font-bold text-deep underline-offset-4 hover:underline"
          >
            {t.auth.login.forgot}
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? t.auth.login.pending : t.auth.login.submit}
        </Button>
      </form>
      <AuthSwitch text={t.auth.login.noAccount} href="/signup" link={t.auth.login.signupLink} />
    </AuthSplit>
  );
}
