"use client";

import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { SourceLabel, creativeThumb } from "@/components/app/CreativeCard";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { Drawer } from "@/components/app/ui/Drawer";
import { useSignedUrl } from "@/hooks/useSignedUrl";
import { isolate } from "@/lib/bidi";
import { formatDate } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { formatCompact } from "@/lib/money";
import type { AdMedia, Creative, Frame } from "@/lib/types";

function secondsLabel(s: number): string {
  const whole = Math.round(s);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function SignedVideo({ path, label }: { path: string; label: string }) {
  const { url } = useSignedUrl("ad-media", path);
  if (!url) return <div className="aspect-video w-full animate-pulse rounded-[18px] bg-light" />;
  return (
    <video
      src={url}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      className="w-full rounded-[18px] bg-navy"
    />
  );
}

function MetaMedia({ media, alt }: { media: AdMedia[]; alt: string }) {
  const { t } = useLocale();
  if (media.length === 0) {
    return (
      <p className="rounded-[18px] bg-light p-4 text-sm text-navy/70">{t.search.drawer.noMedia}</p>
    );
  }
  if (media.length === 1) {
    const [m] = media;
    return m.kind === "video" ? (
      <SignedVideo path={m.stored_path} label={alt} />
    ) : (
      <StorageImage
        bucket="ad-media"
        path={m.stored_path}
        alt={alt}
        className="aspect-square w-full rounded-[18px]"
      />
    );
  }
  // Carousel: horizontal scroll with snap points.
  return (
    <ul className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
      {media.map((m, i) => (
        <li key={m.id} className="w-[78%] shrink-0 snap-start">
          {m.kind === "video" ? (
            <SignedVideo path={m.stored_path} label={`${alt} ${i + 1}/${media.length}`} />
          ) : (
            <StorageImage
              bucket="ad-media"
              path={m.stored_path}
              alt={`${alt} ${i + 1}/${media.length}`}
              className="aspect-square w-full rounded-[18px]"
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-3 py-2.5 text-sm">
      <dt className="text-navy/70">{label}</dt>
      <dd className="min-w-0 break-words font-bold text-navy">{children}</dd>
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 rounded text-deep underline-offset-4 hover:underline"
    >
      <span dir="auto" className="truncate">
        {children}
      </span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
    </a>
  );
}

/** The detail panel for a creative: player or ad media, caption, and every known field. */
export function CreativeDrawer({
  creative,
  frame,
  onClose,
}: {
  creative: Creative | null;
  frame: Frame | null;
  onClose: () => void;
}) {
  const { t, localeTag } = useLocale();
  const d = t.search.drawer;
  const num = (n: number) => isolate(formatCompact(n, localeTag));

  if (!creative)
    return (
      <Drawer open={false} onClose={onClose} title="">
        {null}
      </Drawer>
    );

  const author = creative.author ?? t.search.results.unknownAuthor;
  const thumb = creativeThumb(creative, frame);
  const tiktok = creative.tiktok;
  const meta = creative.meta;
  const caption = meta?.caption ?? creative.text;

  return (
    <Drawer
      open
      onClose={onClose}
      title={author}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <SourceLabel source={creative.source} />
          {creative.created
            ? t.search.results.posted(formatDate(creative.created, localeTag))
            : null}
        </span>
      }
      footer={
        <a
          href={creative.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-deep px-6 text-[15px] font-bold text-white transition hover:bg-navy"
        >
          {d.openOriginal}
          <ExternalLink className="size-4" aria-hidden />
        </a>
      }
    >
      <div className="flex flex-col gap-6">
        {creative.source === "tiktok" ? (
          isDemoMode || !(tiktok?.video_id ?? creative.id) ? (
            <figure>
              <StorageImage
                bucket={thumb.bucket}
                path={thumb.path}
                alt={d.player}
                className="mx-auto aspect-[9/16] max-h-[60dvh] w-auto rounded-[18px]"
              />
              <figcaption className="mt-2 text-center text-xs text-navy/70">
                {d.demoPlayer}
              </figcaption>
            </figure>
          ) : (
            <iframe
              src={`https://www.tiktok.com/embed/v2/${tiktok?.video_id ?? creative.id}`}
              title={d.player}
              allow="encrypted-media; fullscreen"
              loading="lazy"
              className="mx-auto aspect-[9/16] max-h-[70dvh] w-full max-w-[340px] rounded-[18px] border-0 bg-navy"
            />
          )
        ) : (
          <section aria-label={d.media}>
            <MetaMedia media={creative.media} alt={meta?.title ?? author} />
          </section>
        )}

        {frame?.t_seconds != null && creative.source === "tiktok" ? (
          <p className="-mt-3 text-center text-xs text-navy/70">
            {d.bestFrame(isolate(secondsLabel(frame.t_seconds)))}
          </p>
        ) : null}

        {meta?.title || caption ? (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-navy/70">
              {d.caption}
            </h3>
            {meta?.title ? (
              <p dir="auto" className="mt-2 text-start font-bold text-navy">
                {meta.title}
              </p>
            ) : null}
            {caption ? (
              <p
                dir="auto"
                className="mt-1 whitespace-pre-line text-start text-[15px] text-navy/85"
              >
                {caption}
              </p>
            ) : null}
          </section>
        ) : null}

        <dl className="divide-y divide-navy/[0.06]">
          {tiktok ? (
            <>
              <Row label={d.account}>
                {tiktok.author_name ?? author}
                {tiktok.author_fans != null ? (
                  <span className="block text-xs font-normal text-navy/70">
                    {d.followers(num(tiktok.author_fans))}
                  </span>
                ) : null}
              </Row>
              <Row label={d.stats}>
                <span className="flex flex-col gap-0.5 font-normal">
                  <span>{t.search.results.plays(num(creative.plays))}</span>
                  {tiktok.likes != null ? (
                    <span>{t.search.results.likes(num(tiktok.likes))}</span>
                  ) : null}
                  {tiktok.comments != null ? <span>{d.comments(num(tiktok.comments))}</span> : null}
                  {tiktok.shares != null ? <span>{d.shares(num(tiktok.shares))}</span> : null}
                  {tiktok.saves != null ? <span>{d.saves(num(tiktok.saves))}</span> : null}
                </span>
              </Row>
              {tiktok.duration_s != null ? (
                <Row label={d.durationLabel}>{d.duration(tiktok.duration_s)}</Row>
              ) : null}
              {tiktok.hashtags?.length ? (
                <Row label={d.hashtags}>
                  <span dir="ltr" className="font-normal">
                    {tiktok.hashtags.map((h) => `#${h}`).join(" ")}
                  </span>
                </Row>
              ) : null}
            </>
          ) : null}

          {meta ? (
            <>
              {meta.start_date ? (
                <Row label={t.search.sort.days_running}>
                  {meta.is_active || !meta.end_date
                    ? d.running(formatDate(meta.start_date, localeTag))
                    : d.ran(
                        formatDate(meta.start_date, localeTag),
                        formatDate(meta.end_date, localeTag),
                      )}
                  {meta.days_running != null ? (
                    <span className="block text-xs font-normal text-navy/70">
                      {t.search.results.days(meta.days_running)}
                    </span>
                  ) : null}
                </Row>
              ) : null}
              {meta.cta ? (
                <Row label={d.cta}>
                  <span dir="auto">{meta.cta}</span>
                </Row>
              ) : null}
              {meta.landing_url ? (
                <Row label={d.landing}>
                  <ExtLink href={meta.landing_url}>
                    {meta.link_description ?? meta.landing_url}
                  </ExtLink>
                </Row>
              ) : null}
              {meta.countries?.length ? (
                <Row label={d.countries}>{meta.countries.join(", ")}</Row>
              ) : null}
              {meta.platforms?.length ? (
                <Row label={d.platforms}>
                  <span className="capitalize">{meta.platforms.join(", ")}</span>
                </Row>
              ) : null}
              <Row label={d.page}>
                {meta.page_url ? <ExtLink href={meta.page_url}>{author}</ExtLink> : author}
                {meta.page_likes != null ? (
                  <span className="block text-xs font-normal text-navy/70">
                    {d.pageLikes(num(meta.page_likes))}
                  </span>
                ) : null}
              </Row>
            </>
          ) : null}
        </dl>
      </div>
    </Drawer>
  );
}
