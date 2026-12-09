"use client";

import { useId, useState, type ChangeEvent } from "react";
import type { CalculatorField } from "@/content/types";
import { cn } from "@/lib/cn";

interface NumberFieldProps {
  field: CalculatorField;
  value: number;
  onChange: (value: number) => void;
  /** Small note under the label (e.g. "Example fee, edit it"). */
  note?: string;
}

/** A slider and a number input kept in sync. The number input accepts values beyond the slider range. */
export function NumberField({ field, value, onChange, note }: NumberFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const [draft, setDraft] = useState<string | null>(null);
  const percent = Math.min(100, Math.max(0, ((value - field.min) / (field.max - field.min)) * 100));

  function commit(raw: string) {
    const parsed = Number(raw.replace(/\s/g, "").replace(",", "."));
    if (raw.trim() === "" || !Number.isFinite(parsed)) {
      setDraft(null);
      return;
    }
    const max = field.unit === "%" ? 100 : Number.MAX_SAFE_INTEGER;
    onChange(Math.min(max, Math.max(0, parsed)));
    setDraft(null);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <label htmlFor={id} className="text-[14px] font-bold text-navy">
            {field.label}
          </label>
          {note && (
            <p id={noteId} className="text-[12px] text-primary">
              {note}
            </p>
          )}
        </div>
        <div className="flex h-10 items-center rounded-full border border-navy/10 bg-soft-white pe-3 focus-within:border-primary">
          <input
            id={id}
            type="text"
            inputMode="decimal"
            value={draft ?? String(value)}
            aria-describedby={note ? noteId : undefined}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit(e.currentTarget.value);
            }}
            className="w-20 bg-transparent px-3 text-end text-[15px] font-bold tabular-nums text-navy outline-none"
          />
          <span className="text-[12px] font-bold text-navy/50">{field.unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={field.min}
        max={field.max}
        step={field.step}
        value={Math.min(field.max, Math.max(field.min, value))}
        aria-label={field.label}
        aria-valuetext={`${value} ${field.unit}`}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn("axl-range")}
        style={{ ["--fill" as string]: `${percent}%` }}
      />
    </div>
  );
}
