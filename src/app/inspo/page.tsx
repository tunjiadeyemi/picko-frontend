"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Link2,
  Sparkles,
  Upload,
} from "lucide-react";
import { api, ApiError, mediaDisplayUrl } from "@/lib/api";
import type { MoodboardResult, ResolveResult } from "@/lib/types";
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

function slidesFrom(resolved: ResolveResult | null): string[] {
  if (!resolved) return [];
  const list = resolved.images?.length
    ? resolved.images
    : resolved.imageUrl
      ? [resolved.imageUrl]
      : [];
  return list;
}

export default function InspoPage() {
  const [url, setUrl] = useState("");
  const [aesthetic, setAesthetic] =
    useState<(typeof AESTHETICS)[number]["value"]>("auto");
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolveResult | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [board, setBoard] = useState<MoodboardResult | null>(null);

  const slides = useMemo(() => slidesFrom(resolved), [resolved]);
  const isCarousel = slides.length > 1;

  async function buildMoodboard(imageUrl: string, meta: ResolveResult) {
    const mood = await api<MoodboardResult>("/inspo/moodboard", {
      method: "POST",
      body: {
        imageUrl,
        title: meta.title,
        aesthetic,
        source: meta.source,
      },
      auth: false,
    });
    setBoard(mood);
  }

  async function runFromUrl(e: FormEvent) {
    e.preventDefault();
    setResolving(true);
    setLoading(true);
    setError(null);
    setBoard(null);
    setResolved(null);
    setSelectedImage(null);
    try {
      const resolvedRes = await api<ResolveResult>("/inspo/resolve", {
        method: "POST",
        body: { url },
        auth: false,
      });
      setResolved(resolvedRes);
      const list = slidesFrom(resolvedRes);
      const primary = resolvedRes.imageUrl || list[0];
      setSelectedImage(primary);

      // Single image → build immediately. Carousel → wait for slide pick.
      if (list.length <= 1 && primary) {
        await buildMoodboard(primary, resolvedRes);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
    } finally {
      setResolving(false);
      setLoading(false);
    }
  }

  async function generateFromSelected() {
    if (!resolved || !selectedImage) return;
    setLoading(true);
    setError(null);
    setBoard(null);
    try {
      await buildMoodboard(selectedImage, resolved);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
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
    setResolved(null);
    setSelectedImage(null);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const imageBase64 = btoa(binary);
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
      setBoard(mood);
      setResolved({
        source: "image",
        imageUrl: mood.imageUrl,
        images: [mood.imageUrl],
        title: mood.title,
        pageUrl: "",
        warnings: ["Uploaded from your device"],
      });
      setSelectedImage(mood.imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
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
          Paste a product, Instagram, or X link — or drop a photo — and get a
          moodboard for how to wear it. Carousel posts let you pick a slide.
        </p>
      </header>

      <form
        onSubmit={runFromUrl}
        className="picko-rise-delay-1 mt-10 max-w-2xl space-y-5 border-t border-foreground/10 pt-8"
      >
        <div className="space-y-2">
          <Label htmlFor="url">URL</Label>
          <Input
            id="url"
            type="url"
            placeholder="https://www.instagram.com/p/… or product link"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            className="h-11 rounded-sm bg-card/70"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="aesthetic">Aesthetic</Label>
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
            disabled={loading || !url.trim()}
            className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
          >
            {resolving || (loading && !isCarousel) ? (
              <>
                <Loader2 className="animate-spin" />
                {resolving ? "Resolving…" : "Building…"}
              </>
            ) : (
              <>
                <Sparkles />
                Resolve link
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
            <AlertDescription>
              {error}
              <span className="mt-1 block text-muted-foreground">
                Private or blocked social posts often fail — use Upload image
                instead. Instagram carousels need a session cookie on the API
                for all slides.
              </span>
            </AlertDescription>
          </Alert>
        )}
      </form>

      {resolved && (
        <div className="mt-8 space-y-4">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link2 className="size-4" />
            Source:{" "}
            <span className="font-medium text-foreground">{resolved.source}</span>
            {isCarousel && (
              <span className="font-medium text-[var(--signal)]">
                · {slides.length} slides
              </span>
            )}
            {resolved.warnings?.length > 0 && (
              <span>· {resolved.warnings.join(" · ")}</span>
            )}
          </p>

          {isCarousel && (
            <section className="picko-rise space-y-4 border border-foreground/10 bg-card/40 p-4 md:p-5">
              <div>
                <h2 className="text-sm font-semibold tracking-wide uppercase">
                  Pick a slide
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  This Instagram/X post has multiple images. Choose the garment
                  shot to style.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {slides.map((src, i) => {
                  const active = selectedImage === src;
                  return (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => setSelectedImage(src)}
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
              <Button
                type="button"
                onClick={generateFromSelected}
                disabled={loading || !selectedImage}
                className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Building…
                  </>
                ) : (
                  <>
                    <Sparkles />
                    Generate from slide
                  </>
                )}
              </Button>
            </section>
          )}
        </div>
      )}

      {board && (
        <section className="picko-rise mt-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
                {board.title}
              </h2>
              <p className="mt-2 text-[0.7rem] tracking-[0.16em] text-muted-foreground uppercase">
                Aesthetic · {board.aesthetic}
              </p>
            </div>
            <div className="flex gap-1.5">
              {board.palette.map((c) => (
                <span
                  key={c}
                  title={c}
                  className="size-7 border border-foreground/10"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {board.tiles.map((tile, i) => {
              if (tile.kind === "garment") {
                return (
                  <div
                    key={`g-${i}`}
                    className="mb-4 break-inside-avoid overflow-hidden bg-muted"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaDisplayUrl(tile.imageUrl)}
                      alt={tile.label}
                      className="w-full object-cover"
                    />
                    <p className="px-3 py-2.5 text-sm font-medium">
                      {tile.label}
                    </p>
                  </div>
                );
              }
              if (tile.kind === "swatch") {
                return (
                  <div
                    key={`s-${i}`}
                    className="mb-4 break-inside-avoid overflow-hidden border border-foreground/10"
                  >
                    <div
                      className="aspect-[4/3] w-full"
                      style={{ backgroundColor: tile.color }}
                    />
                    <div className="px-3 py-2.5 text-sm">
                      <p className="font-medium">{tile.label}</p>
                      <p className="text-muted-foreground">{tile.color}</p>
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={`t-${i}`}
                  className="mb-4 break-inside-avoid border border-foreground/10 bg-card/60 px-4 py-3"
                >
                  <p className="text-[0.65rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                    {tile.label}
                  </p>
                  <p className="mt-1.5 text-sm leading-snug">{tile.body}</p>
                </div>
              );
            })}
          </div>

          <p className="mt-10 max-w-xl text-sm text-muted-foreground">
            {board.tryOnHint}{" "}
            <Link href="/settings" className="picko-underline text-foreground">
              Settings
            </Link>{" "}
            ·{" "}
            <Link href="/products" className="picko-underline text-foreground">
              Shop
            </Link>
          </p>
        </section>
      )}
    </main>
  );
}
