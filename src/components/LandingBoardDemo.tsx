"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { ArrowUpRight, Loader2, Link2, Play, RotateCcw } from "lucide-react";
import NextImage from "next/image";
import { api, ApiError, mediaDisplayUrl } from "@/lib/api";
import { LANDING_BOARD } from "@/lib/landing-images";
import { ScrollReveal } from "@/components/ScrollReveal";
import type { ResolveResult } from "@/lib/types";

const BOARD_A = LANDING_BOARD.a.src;
const BOARD_B = LANDING_BOARD.b.src;
const BOARD_C = LANDING_BOARD.c.src;

type DemoItem = {
  id: string;
  kind: "polaroid" | "photo" | "goals" | "swatch" | "chip";
  x: number;
  y: number;
  w: number;
  rotate: number;
  z: number;
  imageUrl?: string;
  label?: string;
  color?: string;
};

const INITIAL: DemoItem[] = [
  {
    id: "coat",
    kind: "polaroid",
    x: 10,
    y: 10,
    w: 30,
    rotate: -4,
    z: 3,
    imageUrl: BOARD_A,
    label: "ref · coat",
  },
  {
    id: "space",
    kind: "photo",
    x: 48,
    y: 8,
    w: 28,
    rotate: 3,
    z: 2,
    imageUrl: BOARD_B,
  },
  {
    id: "goals",
    kind: "goals",
    x: 22,
    y: 48,
    w: 32,
    rotate: -1.5,
    z: 4,
  },
  {
    id: "signal",
    kind: "swatch",
    x: 68,
    y: 42,
    w: 12,
    rotate: 6,
    z: 5,
    color: "#ff3b1f",
  },
  {
    id: "heel",
    kind: "chip",
    x: 58,
    y: 58,
    w: 20,
    rotate: 2,
    z: 1,
    imageUrl: BOARD_C,
  },
];

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Unsplash → next/image; pinned/resolve URLs → lazy plain img (any host). */
function BoardThumb({
  src,
  aspect,
  sizes,
  className = "",
}: {
  src: string;
  aspect: string;
  sizes: string;
  className?: string;
}) {
  const display = mediaDisplayUrl(src);
  const isUnsplash = display.includes("images.unsplash.com");

  if (isUnsplash) {
    return (
      <div className={`relative w-full ${aspect}`}>
        <NextImage
          src={display}
          alt=""
          fill
          sizes={sizes}
          quality={68}
          loading="lazy"
          draggable={false}
          className={`object-cover pointer-events-none ${className}`}
        />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={display}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`w-full object-cover pointer-events-none ${aspect} ${className}`}
    />
  );
}

function samplePalette(
  url: string,
): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(["#2F4F4F", "#C4A574", "#F5F0E8", "#FF3B1F"]);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map<string, number>();
        for (let i = 0; i < data.length; i += 16) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a < 200) continue;
          // skip near-white / near-black
          const lum = (r + g + b) / 3;
          if (lum < 28 || lum > 230) continue;
          const key = `${Math.round(r / 32) * 32},${Math.round(g / 32) * 32},${Math.round(b / 32) * 32}`;
          buckets.set(key, (buckets.get(key) ?? 0) + 1);
        }
        const top = [...buckets.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([k]) => {
            const [r, g, b] = k.split(",").map(Number);
            return `#${[r, g, b]
              .map((n) => (n ?? 0).toString(16).padStart(2, "0"))
              .join("")}`;
          });
        resolve(
          top.length
            ? top
            : ["#2F4F4F", "#C4A574", "#F5F0E8", "#FF3B1F"],
        );
      } catch {
        resolve(["#2F4F4F", "#C4A574", "#F5F0E8", "#FF3B1F"]);
      }
    };
    img.onerror = () =>
      resolve(["#2F4F4F", "#C4A574", "#F5F0E8", "#FF3B1F"]);
    img.src = url;
  });
}

export function LandingBoardDemo() {
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [boardInView, setBoardInView] = useState(false);
  const dragRef = useRef<{
    id: string;
    ox: number;
    oy: number;
    startX: number;
    startY: number;
    liveX: number;
    liveY: number;
    el: HTMLDivElement;
    boardW: number;
    boardH: number;
  } | null>(null);
  const dragRaf = useRef(0);

  const [items, setItems] = useState<DemoItem[]>(INITIAL);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [palette, setPalette] = useState<string[]>([
    "#2F4F4F",
    "#C4A574",
    "#F5F0E8",
    "#FF3B1F",
  ]);
  /** One object = one React commit per beat (smoother than 3 setStates). */
  const [motion, setMotion] = useState<{
    playing: boolean;
    beat: "idle" | "scatter" | "focus" | "finale";
    focus: string | null;
    cam: { x: number; y: number; s: number };
  }>({ playing: false, beat: "idle", focus: null, cam: { x: 0, y: 0, s: 1 } });
  const motionTimers = useRef<number[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [url, setUrl] = useState("");
  const [resolving, setResolving] = useState(false);
  const [hint, setHint] = useState<string | null>(
    "Drag pieces — this is the editor feel",
  );
  const [error, setError] = useState<string | null>(null);
  const reduceMotion = useRef(false);

  useEffect(() => {
    reduceMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // Defer palette — not on critical path
    const idle =
      "requestIdleCallback" in window
        ? window.requestIdleCallback.bind(window)
        : (cb: () => void) => window.setTimeout(cb, 200);
    idle(() => {
      void samplePalette(BOARD_A).then(setPalette);
    });
  }, []);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    if (reduceMotion.current) {
      setBoardInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setBoardInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.28 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Drive camera via CSS vars on the stage (compositor-friendly).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty("--cam-x", `${motion.cam.x}%`);
    stage.style.setProperty("--cam-y", `${motion.cam.y}%`);
    stage.style.setProperty("--cam-s", String(motion.cam.s));
  }, [motion.cam]);

  function clearMotionTimers() {
    motionTimers.current.forEach((id) => window.clearTimeout(id));
    motionTimers.current = [];
  }

  function stopMotion() {
    clearMotionTimers();
    setMotion({
      playing: false,
      beat: "idle",
      focus: null,
      cam: { x: 0, y: 0, s: 1 },
    });
  }

  function playMotion() {
    if (reduceMotion.current) {
      setHint("Motion reduced on this device");
      return;
    }
    if (motion.playing) {
      stopMotion();
      return;
    }
    clearMotionTimers();
    setHint("Pieces step into focus — like a storyboard pass");

    const live = itemsRef.current;
    const curated = ["coat", "space", "goals", "signal", "heel"].filter((id) =>
      live.some((i) => i.id === id),
    );
    // User-pinned refs (URL / extras) — include so Play motion tours them too
    const pinned = live
      .filter((i) => !curated.includes(i.id))
      .sort((a, b) => b.z - a.z)
      .map((i) => i.id);
    // Interleave: start with curated story, weave pinned in the middle
    const full =
      pinned.length === 0
        ? curated
        : [
            ...curated.slice(0, 2),
            ...pinned,
            ...curated.slice(2),
          ].filter((id, i, arr) => arr.indexOf(id) === i);

    const narrow =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 640px)").matches;
    // Cap beats for smoothness; still prefer showing at least one pinned piece
    const capped = narrow ? full.slice(0, 4) : full.slice(0, 7);
    const path =
      pinned.length && !capped.some((id) => pinned.includes(id))
        ? [...capped.slice(0, -1), pinned[0]!]
        : capped;

    const schedule = (ms: number, fn: () => void) => {
      motionTimers.current.push(window.setTimeout(fn, ms));
    };

    setMotion({
      playing: true,
      beat: "scatter",
      focus: null,
      cam: { x: 1.5, y: -1, s: 1.03 },
    });

    const step = narrow ? 780 : 880;
    path.forEach((id, i) => {
      schedule(420 + i * step, () => {
        const piece = itemsRef.current.find((it) => it.id === id);
        const cx = piece ? -(piece.x + piece.w / 2 - 50) * 0.24 : 0;
        const cy = piece ? -(piece.y + 16 - 48) * 0.2 : 0;
        setMotion({
          playing: true,
          beat: "focus",
          focus: id,
          cam: { x: cx, y: cy, s: narrow ? 1.1 : 1.12 },
        });
      });
    });

    schedule(420 + path.length * step + 100, () => {
      setMotion({
        playing: true,
        beat: "finale",
        focus: null,
        cam: { x: 0, y: 0, s: 1 },
      });
    });

    schedule(420 + path.length * step + 1100, () => {
      stopMotion();
      setHint("Drag to rearrange — or play again");
    });
  }

  useEffect(() => () => {
    clearMotionTimers();
    if (dragRaf.current) cancelAnimationFrame(dragRaf.current);
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent, id: string) => {
      if (!boardRef.current || motion.playing) return;
      e.preventDefault();
      const el = e.currentTarget as HTMLDivElement;
      el.setPointerCapture(e.pointerId);
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item) return;
      const maxZ = Math.max(...itemsRef.current.map((i) => i.z), 0) + 1;
      el.style.zIndex = String(maxZ + 10);
      const rect = boardRef.current.getBoundingClientRect();
      dragRef.current = {
        id,
        ox: item.x,
        oy: item.y,
        startX: e.clientX,
        startY: e.clientY,
        liveX: item.x,
        liveY: item.y,
        el,
        boardW: rect.width,
        boardH: rect.height,
      };
      setActiveId(id);
      setHint(null);
    },
    [motion.playing],
  );

  const onPointerMove = useCallback((e: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.boardW < 1) return;
    const dx = ((e.clientX - drag.startX) / drag.boardW) * 100;
    const dy = ((e.clientY - drag.startY) / drag.boardH) * 100;
    drag.liveX = clamp(drag.ox + dx, -4, 88);
    drag.liveY = clamp(drag.oy + dy, -4, 82);
    if (dragRaf.current) return;
    dragRaf.current = requestAnimationFrame(() => {
      dragRaf.current = 0;
      const d = dragRef.current;
      if (!d) return;
      // Direct DOM write — no React re-render while dragging
      d.el.style.left = `${d.liveX}%`;
      d.el.style.top = `${d.liveY}%`;
    });
  }, []);

  const onPointerUp = useCallback((e: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (drag) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      if (dragRaf.current) {
        cancelAnimationFrame(dragRaf.current);
        dragRaf.current = 0;
      }
      const { id, liveX, liveY, el } = drag;
      const maxZ = Math.max(...itemsRef.current.map((i) => i.z), 0) + 1;
      setItems((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, x: liveX, y: liveY, z: maxZ } : i,
        ),
      );
      el.style.zIndex = "";
      dragRef.current = null;
    }
    setActiveId(null);
  }, []);

  function resetBoard() {
    setItems(INITIAL);
    setHint("Reset — drag again");
    setError(null);
  }

  async function onDropLink(e: FormEvent) {
    e.preventDefault();
    const raw = url.trim();
    if (!raw) return;
    if (items.length >= 8) {
      setError("Demo board is full — reset to try again");
      return;
    }
    setResolving(true);
    setError(null);
    try {
      const resolved = await api<ResolveResult>("/inspo/resolve", {
        method: "POST",
        body: { url: raw },
        auth: false,
      });
      const imageUrl =
        resolved.imageUrl || resolved.images?.[0] || null;
      if (!imageUrl) throw new Error("No image found for that link");
      const maxZ = Math.max(...items.map((i) => i.z), 0) + 1;
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          kind: "polaroid",
          x: 22 + (prev.length % 3) * 10,
          y: 24 + (prev.length % 2) * 12,
          w: 18,
          rotate: prev.length % 2 === 0 ? -3 : 2.5,
          z: maxZ,
          imageUrl,
          label: (resolved.title || "pinned").slice(0, 28),
        },
      ]);
      setUrl("");
      setHint("Pinned — drag it into place");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Couldn’t resolve that link",
      );
    } finally {
      setResolving(false);
    }
  }

  return (
    <section className="relative px-3 py-4 md:px-5 md:py-6">
      <ScrollReveal kind="scaleIn">
      <div
        data-nav-tone="light"
        className="relative mx-auto w-full max-w-7xl overflow-hidden rounded-[1.75rem] bg-[var(--ink)] px-5 py-12 md:rounded-[2.5rem] md:px-10 md:py-20"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-white/45 uppercase">
              On the board
            </p>
            <h2 className="font-display mt-3 max-w-lg text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Fashion is home base.{" "}
              <span className="font-accent italic font-normal">Curation travels.</span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/55">
              {hint ?? "Rearrange freely — same energy as the real editor."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={playMotion}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-white/20 px-3 text-[0.7rem] font-semibold tracking-wide text-white/85 uppercase transition hover:border-white/40 hover:-translate-y-0.5"
            >
              <Play className="size-3.5" />
              {motion.playing ? "Stop" : "Play motion"}
            </button>
            <button
              type="button"
              onClick={resetBoard}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-white/20 px-3 text-[0.7rem] font-semibold tracking-wide text-white/85 uppercase transition hover:border-white/40 hover:-translate-y-0.5"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </button>
            <Link
              href="/inspo"
              className="group inline-flex h-9 items-center gap-1.5 rounded-sm bg-[var(--signal)] px-3 text-[0.7rem] font-semibold tracking-wide text-white uppercase transition hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)] hover:-translate-y-0.5"
            >
              Open full board
              <ArrowUpRight className="size-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* Palette from the collage */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <p className="text-[0.65rem] font-semibold tracking-[0.12em] text-white/40 uppercase">
            Palette
          </p>
          <div className="flex gap-1.5">
            {palette.map((c) => (
              <span
                key={c}
                title={c}
                className="size-7 rounded-sm border border-white/20 sm:size-8"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Interactive plane */}
        <div
          ref={boardRef}
          className={`landing-board relative mx-auto mt-8 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#14161c] select-none touch-pan-y sm:touch-none ${
            motion.playing ? "landing-board-playing" : ""
          }`}
          style={{
            aspectRatio: "4 / 5",
            maxHeight: "min(70dvh, 36rem)",
            contain: "layout paint",
          }}
        >
          <div
            ref={stageRef}
            className="landing-board-stage absolute inset-0 origin-center"
            data-beat={motion.beat}
          >
          {items.map((item, index) => {
            const isFocus = motion.focus === item.id;
            const dimmed =
              motion.playing && motion.beat === "focus" && motion.focus && !isFocus;
            const scatterX =
              motion.beat === "scatter" ? ((index % 3) - 1) * 3 : 0;
            const scatterY =
              motion.beat === "scatter" ? ((index % 2) * 2 - 1) * 2.5 : 0;
            const focusBump = isFocus ? 1.1 : 1;
            const rot =
              item.rotate +
              (activeId === item.id ? -2 : 0) +
              (isFocus ? -2.5 : 0) +
              (motion.beat === "scatter" ? (index % 2 === 0 ? -4 : 3) : 0);

            return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              aria-label={`Move ${item.label || item.kind}`}
              onPointerDown={(e) => onPointerDown(e, item.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className={`landing-piece absolute cursor-grab touch-none active:cursor-grabbing ${
                isFocus ? "is-focus" : ""
              } ${dimmed ? "is-dim" : ""}`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                width: `${item.w}%`,
                zIndex: isFocus ? 40 : item.z,
                transform: `translate3d(${scatterX}%, ${scatterY}%, 0) rotate(${rot}deg) scale(${focusBump})`,
              }}
            >
              <div
                className={`landing-piece-inner ${boardInView ? "is-entered" : ""} ${
                  boardInView && !motion.playing && activeId !== item.id
                    ? "landing-piece-float"
                    : ""
                }`}
                style={{
                  transitionDelay: boardInView ? `${index * 0.09}s` : "0s",
                  animationDelay: `${0.7 + index * 0.35}s`,
                }}
              >
              {item.kind === "polaroid" && item.imageUrl && (
                <div className="overflow-hidden border border-white/15 bg-[#F7F6F2] p-[6%]">
                  <BoardThumb
                    src={item.imageUrl}
                    aspect="aspect-[4/5]"
                    sizes="(max-width: 640px) 36vw, 220px"
                  />
                  <p className="px-0.5 py-1 text-[0.5rem] tracking-[0.08em] text-[var(--ink)]/70">
                    {item.label || "ref"}
                  </p>
                </div>
              )}
              {item.kind === "photo" && item.imageUrl && (
                <div className="overflow-hidden border border-white/10 bg-white/10">
                  <BoardThumb
                    src={item.imageUrl}
                    aspect="aspect-[5/4]"
                    sizes="(max-width: 640px) 32vw, 200px"
                    className="opacity-90"
                  />
                </div>
              )}
              {item.kind === "chip" && item.imageUrl && (
                <div className="overflow-hidden border border-white/20 opacity-90">
                  <BoardThumb
                    src={item.imageUrl}
                    aspect="aspect-[3/4]"
                    sizes="(max-width: 640px) 16vw, 100px"
                  />
                </div>
              )}
              {item.kind === "goals" && (
                <div className="border border-white/15 bg-[color-mix(in_srgb,var(--signal)_18%,#1a1c22)] px-2 py-2">
                  <p className="text-[0.5rem] font-semibold tracking-[0.14em] text-white/50 uppercase">
                    Goals
                  </p>
                  <p className="mt-1 text-[0.65rem] leading-snug text-white/85">
                    Outfit for Friday dinner
                  </p>
                  <p className="mt-0.5 text-[0.65rem] leading-snug text-white/45 line-through">
                    Stay in this palette
                  </p>
                </div>
              )}
              {item.kind === "swatch" && (
                <div
                  className="aspect-square w-full border border-white/20"
                  style={{ backgroundColor: item.color || "#ff3b1f" }}
                />
              )}
              </div>
            </div>
            );
          })}
          </div>
        </div>

        {/* Light link drop */}
        <form
          onSubmit={(e) => void onDropLink(e)}
          className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <label className="sr-only" htmlFor="landing-pin-url">
            Pin a reference URL
          </label>
          <div className="relative min-w-0 flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-white/35" />
            <input
              id="landing-pin-url"
              type="url"
              inputMode="url"
              placeholder="Paste a product or image link to pin"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="h-10 w-full rounded-sm border border-white/15 bg-white/5 pl-9 pr-3 text-sm text-white placeholder:text-white/35 outline-none focus:border-white/35"
            />
          </div>
          <button
            type="submit"
            disabled={resolving || !url.trim()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-sm border border-white/20 px-4 text-[0.7rem] font-semibold tracking-wide text-white uppercase disabled:opacity-40 hover:border-white/40"
          >
            {resolving ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Pinning…
              </>
            ) : (
              "Pin to board"
            )}
          </button>
        </form>
        {error && (
          <p className="mt-2 text-xs text-[color-mix(in_srgb,var(--signal)_80%,white)]">
            {error}
          </p>
        )}
        <p className="mt-3 text-xs text-white/40">
          Peek the real thing anytime —{" "}
          <Link href="/inspo" className="text-white/70 underline-offset-2 hover:underline">
            start a board
          </Link>{" "}
          or browse{" "}
          <Link href="/boards" className="text-white/70 underline-offset-2 hover:underline">
            your library
          </Link>
          .
        </p>
      </div>
      </ScrollReveal>
    </section>
  );
}
