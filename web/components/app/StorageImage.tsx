"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";
import { useSignedUrl } from "@/hooks/useSignedUrl";
import { cn } from "@/lib/cn";
import type { Bucket } from "@/lib/data/storage";

/**
 * An image from a Storage bucket (signed URL for private buckets). A plain <img>: the
 * URLs are short-lived and per user, so next/image's optimiser can't cache them.
 * `src` shows an external URL instead (store and supplier pictures). Those are loaded without
 * a Referer: 1688/Alibaba's image CDN (alicdn.com) answers 403 when one is sent.
 */
export function StorageImage({
  bucket,
  path,
  src,
  alt,
  className,
  imgClassName,
}: {
  bucket?: Bucket;
  path?: string | null;
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const signed = useSignedUrl(bucket ?? "thumbs", src ? null : path);
  const url = src ?? signed.url;
  const [failed, setFailed] = useState<string | null>(null);
  const loading = !src && signed.isLoading;
  const broken = !url || failed === url || signed.isError;

  return (
    <div className={cn("relative overflow-hidden bg-light", className)}>
      {loading ? (
        <div aria-hidden className="absolute inset-0 animate-pulse bg-navy/[0.06]" />
      ) : broken ? (
        <div className="absolute inset-0 grid place-items-center text-navy/30">
          <ImageOff className="size-6" aria-hidden />
          <span className="sr-only">{alt}</span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- signed, per-user URLs
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy={src ? "no-referrer" : undefined}
          onError={() => setFailed(url)}
          className={cn("absolute inset-0 size-full object-cover", imgClassName)}
        />
      )}
    </div>
  );
}
