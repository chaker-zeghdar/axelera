"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageSwitch } from "@/components/app/shell/LanguageSwitch";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { MotionLines } from "@/components/brand/MotionLines";

/**
 * Auth page frame: the form on the start side, the brand gradient with the mark and the
 * tagline on the end side (hidden below lg, where the logo sits above the form instead).
 */
export function AuthSplit({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { t, dir } = useLocale();
  return (
    <div dir={dir} className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="rounded-full" aria-label={t.auth.backHome}>
            <Logo size={26} />
          </Link>
          <LanguageSwitch className="w-40" />
        </header>

        <main id="main" className="flex flex-1 items-center py-10">
          <div className="mx-auto w-full max-w-[420px]">
            <h1 className="text-[28px] font-bold leading-tight text-navy sm:text-[32px]">
              {title}
            </h1>
            {subtitle ? <p className="mt-2 text-[15px] text-navy/70">{subtitle}</p> : null}
            <div className="mt-8">{children}</div>
          </div>
        </main>

        <footer>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full text-sm font-bold text-navy/70 transition hover:text-navy"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            {t.auth.backHome}
          </Link>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden bg-[image:var(--gradient-brand)] text-white lg:flex">
        <MotionLines className="absolute inset-0 h-full w-full" opacity={0.14} count={9} />
        <div className="relative m-auto flex max-w-md flex-col gap-10 px-12">
          <LogoMark variant="dark" size={84} />
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-white/90">
              {t.auth.tagline}
            </p>
            <p className="mt-4 text-[30px] font-bold leading-tight">{t.auth.panelTitle}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {t.auth.panelPoints.map((point) => (
              <li key={point} className="flex items-start gap-3 text-[15px] text-white/90">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15">
                  <Check className="size-3" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

/** "No account yet? Create an account" line under a form. */
export function AuthSwitch({ text, href, link }: { text?: string; href: string; link: string }) {
  return (
    <p className="mt-8 text-center text-sm text-navy/70">
      {text ? `${text} ` : null}
      <Link href={href} className="rounded font-bold text-deep underline-offset-4 hover:underline">
        {link}
      </Link>
    </p>
  );
}
