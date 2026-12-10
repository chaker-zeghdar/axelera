"use client";

import { Clock, Eye, Heart, Sparkles } from "lucide-react";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { isolate } from "@/lib/bidi";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { formatCompact, formatPercentScore } from "@/lib/money";
import type { Creative, Frame } from "@/lib/types";

/** Plain-text source label: no platform logos (honesty rules). */
export function SourceLabel({
  source,
  className,
}: {
  source: Creative["source"];
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[11px] font-bold",
        source === "tiktok" ? "bg-navy text-white" : "bg-deep text-white",
        className,
      )}
    >
      {source === "tiktok" ? "TikTok" : "Meta"}
    </span>
  );
}

/**
 * The image to show for a creative: the matched frame, else a stored ad image, else the
 * item's first frame. The worker names frames `<item id>_<n>.jpg` and every item has
 * `_0` (its cover, or its first frame), so TikTok videos, which keep no media, still
 * get a picture.
 */
export function creativeThumb(creative: Creative, frame: Frame | null) {
  if (frame?.thumb_path) return { bucket: "thumbs" as const, path: frame.thumb_path };
  const media = creative.media.find((m) => m.kind !== "video");
  if (media) return { bucket: "ad-media" as const, path: media.stored_path };
  if (isDemoMode) {
    const any = creative.media[0];
    return any
      ? { bucket: "ad-media" as const, path: any.stored_path }
      : { bucket: "thumbs" as const, path: null };
  }
  return { bucket: "thumbs" as const, path: `${creative.id}_0.jpg` };
}

/**
 * A TikTok video or Meta ad: best frame, similarity (with "Likely match" above the
 * threshold), source, author, plays/likes or days running, posted date.
 */
export function CreativeCard({
  creative,
  frame,
  score,
  likelyThreshold,
  onOpen,
}: {
  creative: Creative;
  frame: Frame | null;
  /** Cosine similarity 0–1, when the card is a search result. */
  score?: number;
  likelyThreshold?: number;
  onOpen: () => void;
}) {
  const { t, localeTag } = useLocale();
  const thumb = creativeThumb(creative, frame);
  const likely = score !== undefined && likelyThreshold !== undefined && score >= likelyThreshold;
  const author = creative.author ?? t.search.results.unknownAuthor;
  const num = (n: number) => isolate(formatCompact(n, localeTag));

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[22px] bg-white shadow-soft transition duration-300 ease-brand hover:-translate-y-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
      <div className="relative">
        <StorageImage
          bucket={thumb.bucket}
          path={thumb.path}
          alt=""
          className="aspect-[4/5] w-full"
        />
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          <SourceLabel source={creative.source} />
          {score !== undefined ? (
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
                likely ? "bg-deep text-white" : "bg-white/95 text-navy",
              )}
            >
              {formatPercentScore(score, localeTag)}
            </span>
          ) : null}
        </div>
        <div className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-end justify-between gap-1.5">
          {likely ? (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-deep">
              <Sparkles className="size-3.5" aria-hidden />
              {t.search.results.likely}
            </span>
          ) : (
            <span />
          )}
          {isDemoMode ? <IllustrativeTag className="bg-white/95" /> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <h3 dir="auto" className="truncate text-start text-sm font-bold text-navy">
          {/* The whole card is the button: the link stretches over it. */}
          <button
            type="button"
            onClick={onOpen}
            className="text-start outline-none after:absolute after:inset-0 after:content-['']"
            aria-label={`${t.search.results.open(author)}${score !== undefined ? ` · ${t.search.results.score(formatPercentScore(score, localeTag))}` : ""}`}
          >
            {author}
          </button>
        </h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-navy/75">
          {creative.source === "tiktok" ? (
            <>
              <span className="inline-flex items-center gap-1">
                <Eye className="size-3.5" aria-hidden />
                {t.search.results.plays(num(creative.plays))}
              </span>
              {creative.tiktok?.likes != null ? (
                <span className="inline-flex items-center gap-1">
                  <Heart className="size-3.5" aria-hidden />
                  {t.search.results.likes(num(creative.tiktok.likes))}
                </span>
              ) : null}
            </>
          ) : (
            <>
              {creative.meta?.days_running != null ? (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden />
                  {t.search.results.days(creative.meta.days_running)}
                </span>
              ) : null}
              {creative.meta?.is_active != null ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    creative.meta.is_active
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-navy/[0.06] text-navy/70",
                  )}
                >
                  {creative.meta.is_active ? t.search.results.active : t.search.results.inactive}
                </span>
              ) : null}
            </>
          )}
        </div>

        {creative.created ? (
          <p className="mt-auto pt-1 text-xs text-navy/65">
            {t.search.results.posted(formatDate(creative.created, localeTag))}
          </p>
        ) : null}
      </div>
    </article>
  );
}
