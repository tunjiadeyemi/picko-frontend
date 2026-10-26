"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { api, ApiError, mediaDisplayUrl } from "@/lib/api";
import type { MoodboardResult, ResolveResult } from "@/lib/types";
import { EditableMoodboard } from "@/components/EditableMoodboard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const AESTHETICS = [
  { value: "auto", label: "Auto" },
  { value: "minimal", label: "Minimal" },
  { value: "glam", label: "Glam" },
  { value: "street", label: "Street" },
  { value: "romantic", label: "Romantic" },
  { value: "office", label: "Office" },
  { value: "evening", label: "Evening" },
] as const;

type RefDraft = {
  id: string;
  imageUrl: string;
  title: string | null;
  source: ResolveResult["source"];
  slides: string[];
  selected: string;
};

function slidesFrom(resolved: ResolveResult): string[] {
  const list = resolved.images?.length
    ? resolved.images
    : resolved.imageUrl
      ? [resolved.imageUrl]
      : [];
  return list;
}

/** API titles are capped at 200 (Instagram captions often exceed that). */
function clipTitle(title: string | null | undefined): string | undefined {
  if (!title) return undefined;
  const t = title.trim();
  if (!t) return undefined;
  return t.length > 200 ? `${t.slice(0, 197).trimEnd()}…` : t;
}

export default function InspoPage() {
  const [url, setUrl] = useState("");
  const [aesthetic, setAesthetic] =
    useState<(typeof AESTHETICS)[number]["value"]>("auto");
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refs, setRefs] = useState<RefDraft[]>([]);
  const [pendingSlides, setPendingSlides] = useState<{
    resolve: ResolveResult;
    slides: string[];
    selected: string;
  } | null>(null);
  const [board, setBoard] = useState<MoodboardResult | null>(null);

  const canBuild = refs.length > 0;

  function pinImageToBoard(imageUrl: string, label?: string) {
    setBoard((prev) => {
      if (!prev) return prev;
      const layout = [...(prev.layout ?? [])];
      const z = layout.reduce((m, i) => Math.max(m, i.z), 0) + 1;
      layout.push({
        id: crypto.randomUUID(),
        type: "image",
        x: 28,
        y: 22,
        w: 28,
        h: 34,
        z,
        imageUrl,
        label: label || "Pinned",
      });
      return { ...prev, layout };
    });
  }

  async function resolveUrl(raw: string) {
    const resolvedRes = await api<ResolveResult>("/inspo/resolve", {
      method: "POST",
      body: { url: raw },
      auth: false,
    });
    const list = slidesFrom(resolvedRes);
    const primary = resolvedRes.imageUrl || list[0];
    if (!primary) throw new Error("No image found");
    return { resolvedRes, list, primary };
  }

  async function onResolve(e: FormEvent) {
    e.preventDefault();
    setResolving(true);
    setLoading(true);
    setError(null);
    setBoard(null);
    setPendingSlides(null);
    try {
      const { resolvedRes, list, primary } = await resolveUrl(url);
      if (list.length > 1) {
        setPendingSlides({
          resolve: resolvedRes,
          slides: list,
          selected: primary,
        });
      } else {
        addRef(resolvedRes, primary, list);
        setUrl("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setResolving(false);
      setLoading(false);
    }
  }

  function addRef(
    resolvedRes: ResolveResult,
    selected: string,
    slides: string[],
  ) {
    setRefs((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        imageUrl: selected,
        title: resolvedRes.title,
        source: resolvedRes.source,
        slides,
        selected,
      },
    ]);
  }

  function confirmPendingSlide() {
    if (!pendingSlides) return;
    addRef(
      pendingSlides.resolve,
      pendingSlides.selected,
      pendingSlides.slides,
    );
    setPendingSlides(null);
    setUrl("");
  }

  async function buildBoard() {
    if (!refs.length) return;
    setLoading(true);
    setError(null);
    setBoard(null);
    try {
      const mood = await api<MoodboardResult>("/inspo/moodboard", {
        method: "POST",
        auth: false,
        body: {
          aesthetic,
          title: clipTitle(refs[0]?.title),
          source: refs[0]?.source,
          references: refs.map((r) => ({
            imageUrl: r.selected,
            title: clipTitle(r.title),
            source: r.source,
          })),
        },
      });
      setBoard(mood);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError(err instanceof Error ? err.message : "Build failed");
    } finally {
      setLoading(false);
    }
  }

  async function runFromFile(file: File | null) {
    if (!file) return;
    if (file.size > 8_000_000) {
      setError("Image must be 8MB or smaller");
      return;
    }
    setLoading(true);
    setError(null);
    setBoard(null);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const imageBase64 = btoa(binary);
      // Upload path builds a full board from one image; also stash as a ref
      const mood = await api<MoodboardResult>("/inspo/moodboard/upload", {
        method: "POST",
        auth: false,
        body: {
          imageBase64,
          contentType: file.type || "image/jpeg",
          title: file.name.replace(/\.[^.]+$/, "") || "Your piece",
          aesthetic,
        },
      });
      setRefs([
        {
          id: crypto.randomUUID(),
          imageUrl: mood.imageUrl,
          title: mood.title,
          source: "image",
          slides: [mood.imageUrl],
          selected: mood.imageUrl,
        },
      ]);
      setBoard(mood);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  const pendingIsCarousel = useMemo(
    () => (pendingSlides?.slides.length ?? 0) > 1,
    [pendingSlides],
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
      <Link
        href="/"
        className="picko-underline mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Home
      </Link>

      <header className="picko-rise max-w-2xl">
        <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--signal)] uppercase">
          Moodboard
        </p>
        <h1 className="font-display mt-3 text-5xl font-semibold tracking-tight md:text-6xl">
          Style inspo
        </h1>
        <p className="mt-4 text-muted-foreground leading-relaxed">
          Paste links or upload photos — stack references, generate a board,
          then drag, resize, and rearrange until it feels right.
        </p>
      </header>

      <form
        onSubmit={onResolve}
        className="picko-rise-delay-1 mt-10 max-w-2xl space-y-5 border-t border-foreground/10 pt-8"
      >
        <div className="space-y-2">
          <Label htmlFor="url">Add a reference URL</Label>
          <Input
            id="url"
            type="url"
            placeholder="Instagram, product link, or direct image (e.g. i.pinimg.com/…jpg)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="h-11 rounded-sm bg-card/70"
          />
        </div>
        <div className="space-y-2">
          <Label>Aesthetic</Label>
          <div className="flex flex-wrap gap-2">
            {AESTHETICS.map((a) => (
              <button
                key={a.value}
                type="button"
                onClick={() => setAesthetic(a.value)}
                className={`h-9 rounded-sm border px-3 text-sm transition ${
                  aesthetic === a.value
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/15 bg-transparent text-foreground/80 hover:border-foreground/40"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            type="submit"
            disabled={resolving || !url.trim() || refs.length >= 6}
            className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
          >
            {resolving ? (
              <>
                <Loader2 className="animate-spin" />
                Resolving…
              </>
            ) : (
              <>
                <Plus />
                Add reference
              </>
            )}
          </Button>
          <Label
            htmlFor="file"
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm border border-foreground/20 px-4 text-sm font-medium hover:bg-foreground/5"
          >
            <Upload className="size-4" />
            Upload image
            <input
              id="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => runFromFile(e.target.files?.[0] ?? null)}
            />
          </Label>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Couldn’t build inspo</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </form>

      {pendingIsCarousel && pendingSlides && (
        <section className="mt-8 space-y-4 border border-foreground/10 bg-card/40 p-4 md:p-5">
          <div>
            <h2 className="text-sm font-semibold tracking-wide uppercase">
              Pick a slide
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              This post has {pendingSlides.slides.length} images. Choose one to
              add as a reference.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {pendingSlides.slides.map((src, i) => {
              const active = pendingSlides.selected === src;
              return (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() =>
                    setPendingSlides((p) => (p ? { ...p, selected: src } : p))
                  }
                  className={`relative overflow-hidden border text-left transition ${
                    active
                      ? "border-[var(--signal)] ring-2 ring-[var(--signal)]/40"
                      : "border-foreground/10 hover:border-foreground/30"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mediaDisplayUrl(src)}
                    alt={`Slide ${i + 1}`}
                    className="aspect-square w-full object-cover"
                  />
                  <span className="absolute left-2 top-2 bg-black/70 px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-wide text-white uppercase">
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={confirmPendingSlide}
              className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white"
            >
              <Plus />
              Add this slide
            </Button>
            {board && (
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-sm"
                onClick={() => {
                  if (!pendingSlides) return;
                  pinImageToBoard(
                    pendingSlides.selected,
                    pendingSlides.resolve.title || "Carousel pin",
                  );
                }}
              >
                <Plus />
                Pin slide to board
              </Button>
            )}
          </div>
        </section>
      )}

      {refs.length > 0 && (
        <section className="mt-10 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                References ({refs.length}/6)
              </h2>
              <p className="text-sm text-muted-foreground">
                Stack looks, then generate one board.
              </p>
            </div>
            <Button
              type="button"
              onClick={buildBoard}
              disabled={!canBuild || loading}
              className="h-11 rounded-sm bg-foreground px-5 font-semibold tracking-wide uppercase text-background hover:bg-foreground/90"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Building…
                </>
              ) : (
                <>
                  <Sparkles />
                  Generate moodboard
                </>
              )}
            </Button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {refs.map((r) => (
              <li
                key={r.id}
                className="flex gap-3 border border-foreground/10 bg-card/50 p-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaDisplayUrl(r.selected)}
                  alt=""
                  className="size-20 shrink-0 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {r.title || "Reference"}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Link2 className="size-3" />
                    {r.source}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() =>
                        setRefs((prev) => prev.filter((x) => x.id !== r.id))
                      }
                    >
                      <Trash2 className="size-3" />
                      Remove
                    </button>
                    {board && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs text-[var(--signal)] hover:underline"
                        onClick={() =>
                          pinImageToBoard(r.selected, r.title || "Reference")
                        }
                      >
                        <Plus className="size-3" />
                        Pin to board
                      </button>
                    )}
                  </div>
                  {board && r.slides.length > 1 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.slides.map((s, i) => (
                        <button
                          key={`${r.id}-slide-${i}`}
                          type="button"
                          title={`Pin slide ${i + 1}`}
                          onClick={() =>
                            pinImageToBoard(s, `${r.title || "Ref"} · ${i + 1}`)
                          }
                          className="size-8 overflow-hidden border border-foreground/15 hover:border-[var(--signal)]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={mediaDisplayUrl(s)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {board && (
        <div className="mt-14">
          <EditableMoodboard board={board} onBoardUpdate={setBoard} editable />
        </div>
      )}
    </main>
  );
}
