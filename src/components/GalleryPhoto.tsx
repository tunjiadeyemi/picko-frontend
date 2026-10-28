"use client";

import { useState } from "react";
import { galleryPhotoSources } from "@/lib/unsplash-image";

type GalleryPhotoProps = {
  src: string;
  alt: string;
  sizes: string;
  loading?: "lazy" | "eager";
  className?: string;
  /** Shown behind the image until load */
  skeletonClassName?: string;
  onLoad?: () => void;
  onError?: () => void;
};

/**
 * Gallery tile image — Unsplash gets responsive srcset + auto=format;
 * other hosts stay a single lazy URL.
 */
export function GalleryPhoto({
  src,
  alt,
  sizes,
  loading = "lazy",
  className = "",
  skeletonClassName = "absolute inset-0 animate-pulse bg-[#141414]",
  onLoad,
  onError,
}: GalleryPhotoProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const sources = galleryPhotoSources(src, sizes);

  return (
    <>
      {!loaded && !failed && <div className={skeletonClassName} aria-hidden />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={sources.src}
        srcSet={sources.srcSet}
        sizes={sources.sizes}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={loading === "eager" ? "high" : undefined}
        className={`${className} ${loaded ? "opacity-100" : "opacity-0"}`}
        onLoad={() => {
          setLoaded(true);
          onLoad?.();
        }}
        onError={() => {
          setFailed(true);
          onError?.();
        }}
      />
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1a1a1a] text-xs text-neutral-500">
          Unavailable
        </div>
      )}
    </>
  );
}
