"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Field, FormNotice, PasswordField } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { qk } from "@/hooks/queryKeys";
import { signUp } from "@/lib/data/auth";
import { isDemoMode } from "@/lib/env";
import { PASSWORD_MIN, signupSchema, type SignupValues } from "@/lib/forms/authSchemas";
import { zodResolver } from "@/lib/forms/zodResolver";
import { parseSignupPlan } from "@/lib/signupPlan";
import { AuthSplit, AuthSwitch } from "./AuthSplit";
import { useAuthSubmit } from "./useAuthSubmit";

export function SignupForm() {
  const { t, language } = useLocale();
  const router = useRouter();
  const chosen = parseSignupPlan(useSearchParams());
  const client = useQueryClient();
  const { error, run } = useAuthSubmit();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const resolver = useMemo(() => zodResolver(signupSchema(t.auth.validation)), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({ resolver, defaultValues: { email: "", password: "" } });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    let needsConfirmation = false;
    const ok = await run(async () => {
      ({ needsConfirmation } = await signUp(email, password, language));
    });
    if (!ok) return;
    if (needsConfirmation) {
      setSentTo(email);
      return;
    }
    await client.invalidateQueries({ queryKey: qk.viewer });
    router.replace("/onboarding");
    router.refresh();
  });

  if (sentTo) {
    return (
      <AuthSplit title={t.auth.signup.checkTitle}>
        <div className="flex flex-col items-start gap-5" role="status">
          <span className="grid size-14 place-items-center rounded-full bg-light text-primary">
            <MailCheck className="size-7" aria-hidden />
          </span>
          <p className="text-[15px] text-navy/80">{t.auth.signup.checkBody(sentTo)}</p>
        </div>
        <AuthSwitch text={t.auth.signup.haveAccount} href="/login" link={t.auth.signup.loginLink} />
      </AuthSplit>
    );
  }

  return (
    <AuthSplit title={t.auth.signup.title} subtitle={t.auth.signup.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {chosen ? (
          <FormNotice tone="info">
            {chosen.plan === "pro" ? t.auth.signup.planPro : t.auth.signup.planFree}
          </FormNotice>
        ) : null}
        {isDemoMode ? <FormNotice tone="info">{t.auth.demoHint}</FormNotice> : null}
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
        <PasswordField
          label={t.auth.password}
          autoComplete="new-password"
          hint={t.auth.passwordHint(PASSWORD_MIN)}
          error={errors.password?.message}
          {...register("password")}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? t.auth.signup.pending : t.auth.signup.submit}
        </Button>
      </form>
      <AuthSwitch text={t.auth.signup.haveAccount} href="/login" link={t.auth.signup.loginLink} />
    </AuthSplit>
  );
}
