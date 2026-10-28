/** Unsplash CDN helpers — hotlink with responsive widths (API guidelines). */

export function isUnsplashUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return /(?:^|\.)images\.unsplash\.com$/i.test(new URL(url).hostname);
  } catch {
    return /images\.unsplash\.com/i.test(url);
  }
}

/** Rewrite / append Unsplash size + quality params on a hotlink URL. */
export function unsplashSized(
  url: string,
  width: number,
  quality = 75,
): string {
  try {
    const u = new URL(url);
    u.searchParams.set("w", String(Math.round(width)));
    u.searchParams.set("q", String(quality));
    u.searchParams.set("auto", "format");
    if (!u.searchParams.has("fit")) u.searchParams.set("fit", "crop");
    return u.toString();
  } catch {
    return url;
  }
}

export function unsplashSrcSet(
  url: string,
  widths: number[] = [400, 700, 900, 1200],
  quality = 75,
): string {
  return widths
    .map((w) => `${unsplashSized(url, w, quality)} ${w}w`)
    .join(", ");
}

export type GalleryPhotoSources = {
  src: string;
  srcSet?: string;
  sizes: string;
};

/** Build display sources for a gallery tile (Unsplash → srcset; else plain URL). */
export function galleryPhotoSources(
  url: string,
  sizes: string,
  opts?: { widths?: number[]; defaultWidth?: number; quality?: number },
): GalleryPhotoSources {
  const quality = opts?.quality ?? 75;
  const widths = opts?.widths ?? [400, 700, 900, 1200];
  const defaultWidth = opts?.defaultWidth ?? 700;

  if (!isUnsplashUrl(url)) {
    return { src: url, sizes };
  }

  return {
    src: unsplashSized(url, defaultWidth, quality),
    srcSet: unsplashSrcSet(url, widths, quality),
    sizes,
  };
}
