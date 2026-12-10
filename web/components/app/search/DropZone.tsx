"use client";

import { Camera, ImagePlus, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { cn } from "@/lib/cn";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image";

const ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");

function firstImage(files: FileList | null | undefined): File | null {
  if (!files) return null;
  return Array.from(files).find((f) => f.type.startsWith("image/")) ?? files[0] ?? null;
}

/**
 * Big drop zone: drag & drop, click to browse, paste from the clipboard (anywhere on the
 * page), and the camera on phones. Hands the raw file to `onFile`; checks happen there.
 */
export function DropZone({
  onFile,
  disabled = false,
  preview,
  className,
}: {
  onFile: (file: File) => void;
  disabled?: boolean;
  /** Shown instead of the prompt while the picked photo is being searched. */
  preview?: string | null;
  className?: string;
}) {
  const { t } = useLocale();
  const inputId = useId();
  const hintId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  // Paste anywhere on the page (Ctrl+V / long-press → Paste).
  useEffect(() => {
    if (disabled) return;
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input:not([type=file]), textarea, [contenteditable=true]")) return;
      const file = firstImage(event.clipboardData?.files);
      if (file) {
        event.preventDefault();
        onFile(file);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [disabled, onFile]);

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (disabled) return;
    const file = firstImage(event.dataTransfer.files);
    if (file) onFile(file);
  };

  const pick = (files: FileList | null, input: HTMLInputElement | null) => {
    const file = firstImage(files);
    if (input) input.value = "";
    if (file) onFile(file);
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current += 1;
        if (!disabled) setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        depth.current -= 1;
        if (depth.current <= 0) setDragging(false);
      }}
      onDrop={onDrop}
      className={cn(
        "relative flex min-h-[300px] flex-col items-center justify-center gap-5 overflow-hidden rounded-[28px] border-2 border-dashed px-6 py-10 text-center transition",
        dragging ? "border-primary bg-light" : "border-navy/15 bg-white",
        disabled && "pointer-events-none",
        className,
      )}
    >
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- local preview (blob: URL)
        <img
          src={preview}
          alt=""
          className="absolute inset-0 size-full object-cover opacity-15 blur-[2px]"
        />
      ) : null}

      <span
        aria-hidden
        className={cn(
          "relative grid size-16 place-items-center rounded-[20px] transition",
          dragging ? "bg-primary text-white" : "bg-light text-primary",
        )}
      >
        {dragging ? <Upload className="size-7" /> : <ImagePlus className="size-7" />}
      </span>
      <div className="relative">
        <p className="text-lg font-bold text-navy">
          {dragging ? t.search.drop.dragging : t.search.drop.title}
        </p>
        <p id={hintId} className="mt-1 text-sm text-navy/70">
          {t.search.drop.formats}
        </p>
      </div>

      <div className="relative flex flex-wrap items-center justify-center gap-3">
        <input
          ref={fileRef}
          id={inputId}
          type="file"
          accept={ACCEPT}
          aria-describedby={hintId}
          disabled={disabled}
          onChange={(e) => pick(e.target.files, e.target)}
          className="sr-only"
        />
        <label
          htmlFor={inputId}
          className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-deep px-6 text-[15px] font-bold text-white shadow-[0_14px_30px_-14px_rgba(8,127,209,.8)] transition hover:bg-navy has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
        >
          {t.search.drop.browse}
        </label>
        {/* Phones: open the camera directly. */}
        <input
          ref={cameraRef}
          id={`${inputId}-camera`}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={disabled}
          onChange={(e) => pick(e.target.files, e.target)}
          className="sr-only"
        />
        <label
          htmlFor={`${inputId}-camera`}
          className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-light px-5 text-[15px] font-bold text-navy transition hover:bg-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent md:hidden"
        >
          <Camera className="size-4" aria-hidden />
          {t.search.drop.camera}
        </label>
      </div>
      <p className="relative hidden text-xs text-navy/60 md:block">{t.search.drop.paste}</p>
    </div>
  );
}
