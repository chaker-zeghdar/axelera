"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";

export const inputClasses = cn(
  "h-12 w-full rounded-[16px] border border-navy/15 bg-white px-4 text-[15px] text-navy",
  "placeholder:text-navy/60 transition hover:border-primary/50",
  "focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  "aria-[invalid=true]:border-red-600",
);

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  error?: string;
  hint?: ReactNode;
  ref?: Ref<HTMLInputElement>;
  /** Extra content inside the input box, on the end side (e.g. a show-password button). */
  end?: ReactNode;
}

/** Labelled input with hint and error wired to aria-describedby / aria-invalid. */
export function Field({ label, error, hint, end, className, ref, ...input }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-navy">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          className={cn(inputClasses, end ? "pe-12" : "")}
          {...input}
        />
        {end ? <div className="absolute inset-y-0 end-1 flex items-center">{end}</div> : null}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-sm font-bold text-red-700">
          {error}
        </p>
      ) : null}
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-sm text-navy/70">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Password input with a show / hide toggle. */
export function PasswordField(props: Omit<FieldProps, "type" | "end">) {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...props}
      type={visible ? "text" : "password"}
      end={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          className="grid size-10 place-items-center rounded-full text-navy/60 transition hover:bg-light hover:text-navy"
        >
          {visible ? (
            <EyeOff className="size-[18px]" aria-hidden />
          ) : (
            <Eye className="size-[18px]" aria-hidden />
          )}
        </button>
      }
    />
  );
}

/** A form-level message (server error, success, demo note). */
export function FormNotice({
  tone,
  children,
}: {
  tone: "error" | "info" | "success";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-[16px] px-4 py-3 text-sm",
        tone === "error" && "bg-red-50 font-bold text-red-800",
        tone === "info" && "bg-light text-navy",
        tone === "success" && "bg-emerald-50 font-bold text-emerald-800",
      )}
    >
      {children}
    </div>
  );
}
