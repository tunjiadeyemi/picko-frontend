/** Unsplash helpers — keep landing assets small on slow / mobile links. */

export function unsplashPhoto(
  photoId: string,
  opts: { w: number; q?: number } = { w: 800 },
) {
  const q = opts.q ?? 72;
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${opts.w}&q=${q}`;
}

export const LANDING_HERO = {
  id: "photo-1558171813-4c088753af8f",
  /** Intrinsic aspect used by next/image sizing */
  width: 2400,
  height: 1600,
  /** Mobile-first: phone ≈ 640–800, tablet 1200, desktop 1600 */
  src: unsplashPhoto("photo-1558171813-4c088753af8f", { w: 1200, q: 70 }),
};

export const LANDING_BOARD = {
  a: {
    id: "photo-1490481651871-ab68de25d43d",
    src: unsplashPhoto("photo-1490481651871-ab68de25d43d", { w: 480, q: 70 }),
    width: 480,
    height: 600,
  },
  b: {
    id: "photo-1618221195710-dd6b41faaea6",
    src: unsplashPhoto("photo-1618221195710-dd6b41faaea6", { w: 480, q: 70 }),
    width: 480,
    height: 384,
  },
  c: {
    id: "photo-1515886657613-9f3515b0c78f",
    src: unsplashPhoto("photo-1515886657613-9f3515b0c78f", { w: 360, q: 70 }),
    width: 360,
    height: 480,
  },
} as const;
