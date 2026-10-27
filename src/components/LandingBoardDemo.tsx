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
import { api, ApiError, mediaDisplayUrl } from "@/lib/api";
import type { ResolveResult } from "@/lib/types";

const BOARD_A =
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=640&auto=format&fit=crop";
const BOARD_B =
  "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=640&auto=format&fit=crop";
const BOARD_C =
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=480&auto=format&fit=crop";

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
    x: 6,
    y: 10,
    w: 40,
    rotate: -4,
    z: 3,
    imageUrl: BOARD_A,
    label: "ref · coat",
  },
  {
    id: "space",
    kind: "photo",
    x: 52,
    y: 4,
    w: 36,
    rotate: 3,
    z: 2,
    imageUrl: BOARD_B,
  },
  {
    id: "goals",
    kind: "goals",
    x: 28,
    y: 58,
    w: 42,
    rotate: -1.5,
    z: 4,
  },
  {
    id: "signal",
    kind: "swatch",
    x: 72,
    y: 48,
    w: 14,
    rotate: 6,
    z: 5,
    color: "#ff3b1f",
  },
  {
    id: "heel",
    kind: "chip",
    x: 68,
    y: 68,
    w: 24,
    rotate: 2,
    z: 1,
    imageUrl: BOARD_C,
  },
];

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function samplePalette(
  url: string,
): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new Image();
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
  const dragRef = useRef<{
    id: string;
    ox: number;
    oy: number;
    startX: number;
    startY: number;
  } | null>(null);

  const [items, setItems] = useState<DemoItem[]>(INITIAL);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [palette, setPalette] = useState<string[]>([
    "#2F4F4F",
    "#C4A574",
    "#F5F0E8",
    "#FF3B1F",
  ]);
  const [motionPlaying, setMotionPlaying] = useState(false);
  const [motionFocus, setMotionFocus] = useState<string | null>(null);
  const [motionBeat, setMotionBeat] = useState<
    "idle" | "scatter" | "focus" | "finale"
  >("idle");
  const [camera, setCamera] = useState({ x: 0, y: 0, s: 1 });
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
    void samplePalette(BOARD_A).then(setPalette);
  }, []);

  function clearMotionTimers() {
    motionTimers.current.forEach((id) => window.clearTimeout(id));
    motionTimers.current = [];
  }

  function stopMotion() {
    clearMotionTimers();
    setMotionPlaying(false);
    setMotionFocus(null);
    setMotionBeat("idle");
    setCamera({ x: 0, y: 0, s: 1 });
  }

  function playMotion() {
    if (reduceMotion.current) {
      setHint("Motion reduced on this device");
      return;
    }
    if (motionPlaying) {
      stopMotion();
      return;
    }
    clearMotionTimers();
    setMotionPlaying(true);
    setHint("Pieces step into focus — like a storyboard pass");

    const live = itemsRef.current;
    const order = live
      .slice()
      .sort((a, b) => a.z - b.z)
      .map((i) => i.id);
    const sequence = ["coat", "space", "goals", "signal", "heel"].filter((id) =>
      live.some((i) => i.id === id),
    );
    const path = sequence.length >= 3 ? sequence : order.slice(0, 5);

    const schedule = (ms: number, fn: () => void) => {
      motionTimers.current.push(window.setTimeout(fn, ms));
    };

    // Beat 1 — pieces flare apart, then we tour each one
    setMotionBeat("scatter");
    setMotionFocus(null);
    setCamera({ x: 2, y: -1, s: 1.04 });

    path.forEach((id, i) => {
      schedule(550 + i * 950, () => {
        const piece = itemsRef.current.find((it) => it.id === id);
        setMotionBeat("focus");
        setMotionFocus(id);
        const cx = piece ? -(piece.x + piece.w / 2 - 50) * 0.28 : 0;
        const cy = piece ? -(piece.y + piece.w * 0.35 - 45) * 0.24 : 0;
        setCamera({ x: cx, y: cy, s: 1.14 });
        setItems((prev) => {
          const maxZ = Math.max(...prev.map((p) => p.z), 0) + 1;
          return prev.map((p) => (p.id === id ? { ...p, z: maxZ } : p));
        });
      });
    });

    schedule(550 + path.length * 950 + 150, () => {
      setMotionBeat("finale");
      setMotionFocus(null);
      setCamera({ x: 0, y: 0, s: 1 });
    });

    schedule(550 + path.length * 950 + 1300, () => {
      stopMotion();
      setHint("Drag to rearrange — or play again");
    });
  }

  useEffect(() => () => clearMotionTimers(), []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent, id: string) => {
      if (!boardRef.current) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const item = items.find((i) => i.id === id);
      if (!item) return;
      const maxZ = Math.max(...items.map((i) => i.z), 0) + 1;
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, z: maxZ } : i)),
      );
      dragRef.current = {
        id,
        ox: item.x,
        oy: item.y,
        startX: e.clientX,
        startY: e.clientY,
      };
      setActiveId(id);
      setHint(null);
    },
    [items],
  );

  const onPointerMove = useCallback((e: ReactPointerEvent) => {
    const drag = dragRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;
    const rect = board.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dx = ((e.clientX - drag.startX) / rect.width) * 100;
    const dy = ((e.clientY - drag.startY) / rect.height) * 100;
    setItems((prev) =>
      prev.map((i) =>
        i.id === drag.id
          ? {
              ...i,
              x: clamp(drag.ox + dx, -4, 88),
              y: clamp(drag.oy + dy, -4, 82),
            }
          : i,
      ),
    );
  }, []);

  const onPointerUp = useCallback((e: ReactPointerEvent) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
    }
    dragRef.current = null;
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
          x: 18 + (prev.length % 3) * 8,
          y: 22 + (prev.length % 2) * 10,
          w: 34,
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
    <section className="relative overflow-hidden border-t border-foreground/10 bg-[var(--ink)] py-14 md:py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-white/45 uppercase">
              On the board
            </p>
            <h2 className="font-display mt-3 max-w-lg text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Fashion is home base. Curation travels.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/55">
              {hint ?? "Rearrange freely — same energy as the real editor."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={playMotion}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-white/20 px-3 text-[0.7rem] font-semibold tracking-wide text-white/85 uppercase hover:border-white/40"
            >
              <Play className="size-3.5" />
              {motionPlaying ? "Stop" : "Play motion"}
            </button>
            <button
              type="button"
              onClick={resetBoard}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-white/20 px-3 text-[0.7rem] font-semibold tracking-wide text-white/85 uppercase hover:border-white/40"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </button>
            <Link
              href="/inspo"
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[var(--signal)] px-3 text-[0.7rem] font-semibold tracking-wide text-white uppercase hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
            >
              Open full board
              <ArrowUpRight className="size-3.5" />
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
          className={`landing-board relative mx-auto mt-8 w-full overflow-hidden rounded-sm border border-white/10 bg-[#14161c] touch-none select-none ${
            motionPlaying ? "landing-board-playing" : ""
          }`}
          style={{
            aspectRatio: "4 / 5",
            maxHeight: "min(70dvh, 36rem)",
          }}
        >
          <div
            className="landing-board-stage absolute inset-0 origin-center will-change-transform"
            style={{
              transform: `translate(${camera.x}%, ${camera.y}%) scale(${camera.s})`,
              transition: motionPlaying
                ? "transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)"
                : "transform 0.35s ease",
            }}
          >
          {items.map((item, index) => {
            const isFocus = motionFocus === item.id;
            const dimmed =
              motionPlaying &&
              motionBeat === "focus" &&
              motionFocus &&
              !isFocus;
            const scatterX =
              motionBeat === "scatter" ? ((index % 3) - 1) * 4 : 0;
            const scatterY =
              motionBeat === "scatter" ? ((index % 2) * 2 - 1) * 3 : 0;
            const focusBump = isFocus ? 1.12 : motionBeat === "finale" ? 1.02 : 1;
            const rot =
              item.rotate +
              (activeId === item.id ? -2 : 0) +
              (isFocus ? -3 : 0) +
              (motionBeat === "scatter" ? (index % 2 === 0 ? -5 : 4) : 0);

            return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              aria-label={`Move ${item.label || item.kind}`}
              onPointerDown={(e) => {
                if (motionPlaying) return;
                onPointerDown(e, item.id);
              }}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className={`absolute cursor-grab active:cursor-grabbing ${
                activeId === item.id || isFocus ? "landing-board-lift" : ""
              }`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                width: `${item.w}%`,
                zIndex: isFocus ? 40 : item.z,
                opacity: dimmed ? 0.35 : 1,
                filter: dimmed ? "blur(1px)" : undefined,
                transform: `translate(${scatterX}%, ${scatterY}%) rotate(${rot}deg) scale(${focusBump})`,
                transition:
                  "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s ease, filter 0.5s ease",
                touchAction: "none",
              }}
            >
              {item.kind === "polaroid" && item.imageUrl && (
                <div className="overflow-hidden border border-white/15 bg-[#F7F6F2] p-[6%] shadow-[0_2px_0_rgba(0,0,0,0.25)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mediaDisplayUrl(item.imageUrl)}
                    alt=""
                    draggable={false}
                    className="aspect-[4/5] w-full object-cover pointer-events-none"
                  />
                  <p className="px-0.5 py-1.5 text-[0.55rem] tracking-[0.08em] text-[var(--ink)]/70 sm:text-[0.65rem]">
                    {item.label || "ref"}
                  </p>
                </div>
              )}
              {item.kind === "photo" && item.imageUrl && (
                <div className="overflow-hidden border border-white/10 bg-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mediaDisplayUrl(item.imageUrl)}
                    alt=""
                    draggable={false}
                    className="aspect-[5/4] w-full object-cover opacity-90 pointer-events-none"
                  />
                </div>
              )}
              {item.kind === "chip" && item.imageUrl && (
                <div className="overflow-hidden border border-white/20 opacity-90">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mediaDisplayUrl(item.imageUrl)}
                    alt=""
                    draggable={false}
                    className="aspect-[3/4] w-full object-cover pointer-events-none"
                  />
                </div>
              )}
              {item.kind === "goals" && (
                <div className="border border-white/15 bg-[color-mix(in_srgb,var(--signal)_18%,#1a1c22)] px-3 py-2.5 sm:px-4 sm:py-3">
                  <p className="text-[0.55rem] font-semibold tracking-[0.14em] text-white/50 uppercase sm:text-[0.6rem]">
                    Goals
                  </p>
                  <p className="mt-1.5 text-xs text-white/85 sm:text-sm">
                    Outfit for Friday dinner
                  </p>
                  <p className="mt-1 text-xs text-white/45 line-through sm:text-sm">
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
    </section>
  );
}
