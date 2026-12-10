"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState, type FormEvent } from "react";
import type { WaitlistLabels } from "@/content/types";
import { WILAYAS } from "@/content/wilayas";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import {
  fieldErrors,
  waitlistSchema,
  type WaitlistField,
  type WaitlistSource,
} from "@/lib/waitlist";

type Status = "idle" | "submitting" | "success" | "error";

function SuccessCheck() {
  return (
    <svg viewBox="0 0 64 64" className="size-16" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="none" stroke="var(--light)" strokeWidth="5" />
      <motion.circle
        cx="32"
        cy="32"
        r="28"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: easeBrand }}
      />
      <motion.path
        d="M20 33 L28.5 41.5 L44 25"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 0.55, ease: easeBrand }}
      />
    </svg>
  );
}

export function WaitlistForm({
  labels,
  source = "landing",
}: {
  labels: WaitlistLabels;
  source?: WaitlistSource;
}) {
  const id = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Partial<Record<WaitlistField, string>>>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const messageFor = (field: WaitlistField) =>
    errors[field] === "email"
      ? labels.errors.email
      : errors[field] === "phone"
        ? labels.errors.phone
        : labels.errors.generic;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const parsed = waitlistSchema.safeParse(data);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setErrors(errs);
      if (errs.email) emailRef.current?.focus();
      else if (errs.phone) phoneRef.current?.focus();
      return;
    }
    setErrors({});
    setStatus("submitting");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setStatus("success");
        return;
      }
      const body: { errors?: Partial<Record<WaitlistField, string>> } = await res
        .json()
        .catch(() => ({}));
      if (body.errors && Object.keys(body.errors).length) {
        setErrors(body.errors);
        setStatus("idle");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  const inputClass = (invalid: boolean) =>
    cn(
      "h-12 w-full rounded-full border bg-soft-white px-5 text-[15px] font-medium text-navy outline-none transition-colors placeholder:text-navy/35",
      invalid ? "border-red-400 focus:border-red-500" : "border-navy/10 focus:border-primary",
    );

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === "success" ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
          transition={{ duration: 0.5, ease: easeBrand }}
          className="flex flex-col items-center gap-4 py-8 text-center"
        >
          <SuccessCheck />
          <h4
            // Focus on mount: with mode="wait" this node appears only after the form's exit.
            ref={(el) => el?.focus({ preventScroll: true })}
            tabIndex={-1}
            className="text-2xl text-navy"
          >
            {labels.successTitle}
          </h4>
          <p className="text-navy/70">{labels.successText}</p>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          onSubmit={onSubmit}
          exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
          transition={{ duration: 0.3 }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-email`} className="text-[14px] font-bold text-navy">
              {labels.email}
            </label>
            <input
              ref={emailRef}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder={labels.emailPlaceholder}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${id}-email-error` : undefined}
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && (
              <p id={`${id}-email-error`} className="ps-4 text-[13px] font-bold text-red-700">
                {messageFor("email")}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-phone`} className="text-[14px] font-bold text-navy">
                {labels.phone} <span className="font-medium text-navy/70">({labels.optional})</span>
              </label>
              <input
                ref={phoneRef}
                id={`${id}-phone`}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder={labels.phonePlaceholder}
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={errors.phone ? `${id}-phone-error` : undefined}
                className={inputClass(Boolean(errors.phone))}
              />
              {errors.phone && (
                <p id={`${id}-phone-error`} className="ps-4 text-[13px] font-bold text-red-700">
                  {messageFor("phone")}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-wilaya`} className="text-[14px] font-bold text-navy">
                {labels.wilaya}{" "}
                <span className="font-medium text-navy/70">({labels.optional})</span>
              </label>
              <div className="relative">
                <select
                  id={`${id}-wilaya`}
                  name="wilaya"
                  defaultValue=""
                  className={cn(inputClass(Boolean(errors.wilaya)), "appearance-none pe-10")}
                >
                  <option value="">{labels.wilayaPlaceholder}</option>
                  {WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
                <span
                  aria-hidden
                  className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-navy/70"
                >
                  ▾
                </span>
              </div>
            </div>
          </div>

          <input type="hidden" name="source" value={source} />

          {/* Honeypot: hidden from people and assistive tech */}
          <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
            <label>
              Website
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <button
            type="submit"
            disabled={status === "submitting"}
            className="group mt-1 inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-navy px-7 text-base font-bold text-white shadow-[0_18px_36px_-16px_rgba(16,27,115,.8)] transition-colors hover:bg-deep disabled:opacity-70"
          >
            {status === "submitting" ? (
              <>
                <Loader2 aria-hidden className="size-5 animate-spin" />
                {labels.submitting}
              </>
            ) : (
              <>
                {labels.submit}
                <ArrowRight
                  aria-hidden
                  className="size-[18px] transition-transform group-hover:translate-x-1 rtl:-scale-x-100"
                />
              </>
            )}
          </button>

          <p role="status" aria-live="polite" className="text-center text-[13px] text-navy/70">
            {status === "error" ? (
              <span className="font-bold text-red-700">{labels.errors.generic}</span>
            ) : (
              labels.privacy
            )}
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
