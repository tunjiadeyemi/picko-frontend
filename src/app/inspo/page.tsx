"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Link2,
  Sparkles,
  Upload,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { MoodboardResult, ResolveResult } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const AESTHETICS = [
  { value: "auto", label: "Auto" },
  { value: "minimal", label: "Minimal" },
  { value: "glam", label: "Glam" },
  { value: "street", label: "Street" },
  { value: "romantic", label: "Romantic" },
  { value: "office", label: "Office" },
  { value: "evening", label: "Evening" },
] as const;

export default function InspoPage() {
  const [url, setUrl] = useState("");
  const [aesthetic, setAesthetic] =
    useState<(typeof AESTHETICS)[number]["value"]>("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolveResult | null>(null);
  const [board, setBoard] = useState<MoodboardResult | null>(null);

  async function runFromUrl(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setBoard(null);
    setResolved(null);
    try {
      const resolvedRes = await api<ResolveResult>("/inspo/resolve", {
        method: "POST",
        body: { url },
        auth: false,
      });
      setResolved(resolvedRes);
      const mood = await api<MoodboardResult>("/inspo/moodboard", {
        method: "POST",
        body: {
          imageUrl: resolvedRes.imageUrl,
          title: resolvedRes.title,
          aesthetic,
          source: resolvedRes.source,
        },
        auth: false,
      });
      setBoard(mood);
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
        title: mood.title,
        pageUrl: "",
        warnings: ["Uploaded from your device"],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <Button variant="ghost" size="sm" asChild className="mb-6 px-0">
        <Link href="/">
          <ArrowLeft />
          Home
        </Link>
      </Button>

      <div className="max-w-2xl">
        <p className="font-[family-name:var(--font-display)] text-4xl md:text-5xl">
          Style inspo
        </p>
        <p className="mt-3 text-muted-foreground">
          Paste a product, Instagram, or X link — or drop a photo — and get a
          moodboard for how to wear it.
        </p>
      </div>

      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Paste a link</CardTitle>
          <CardDescription>
            Product pages work best. Instagram and X are supported when the post
            is public.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={runFromUrl} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://…"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="aesthetic">Aesthetic</Label>
              <select
                id="aesthetic"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                value={aesthetic}
                onChange={(e) =>
                  setAesthetic(
                    e.target.value as (typeof AESTHETICS)[number]["value"],
                  )
                }
              >
                {AESTHETICS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={loading || !url.trim()}>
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
              <Label
                htmlFor="file"
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input px-4 text-sm font-medium hover:bg-accent"
              >
                <Upload className="size-4" />
                Or upload image
                <input
                  id="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => runFromFile(e.target.files?.[0] ?? null)}
                />
              </Label>
            </div>
          </form>

          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>Couldn’t build inspo</AlertTitle>
              <AlertDescription>
                {error}
                <span className="mt-1 block text-muted-foreground">
                  Private or blocked social posts often fail — use Upload image
                  instead.
                </span>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {resolved && (
        <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link2 className="size-4" />
          Source: <span className="font-medium text-foreground">{resolved.source}</span>
          {resolved.warnings?.length > 0 && (
            <span>· {resolved.warnings.join(" · ")}</span>
          )}
        </p>
      )}

      {board && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-3xl">
                {board.title}
              </h2>
              <p className="text-sm text-muted-foreground capitalize">
                Aesthetic: {board.aesthetic}
              </p>
            </div>
            <div className="flex gap-2">
              {board.palette.map((c) => (
                <span
                  key={c}
                  title={c}
                  className="size-8 rounded-full border"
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
                    className="mb-4 break-inside-avoid overflow-hidden rounded-xl bg-muted"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tile.imageUrl}
                      alt={tile.label}
                      className="w-full object-cover"
                    />
                    <p className="px-3 py-2 text-sm font-medium">{tile.label}</p>
                  </div>
                );
              }
              if (tile.kind === "swatch") {
                return (
                  <div
                    key={`s-${i}`}
                    className="mb-4 break-inside-avoid overflow-hidden rounded-xl border"
                  >
                    <div
                      className="aspect-[4/3] w-full"
                      style={{ backgroundColor: tile.color }}
                    />
                    <div className="px-3 py-2 text-sm">
                      <p className="font-medium">{tile.label}</p>
                      <p className="text-muted-foreground">{tile.color}</p>
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={`t-${i}`}
                  className="mb-4 break-inside-avoid rounded-xl border bg-card px-4 py-3"
                >
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {tile.label}
                  </p>
                  <p className="mt-1 text-sm leading-snug">{tile.body}</p>
                </div>
              );
            })}
          </div>

          <p className="mt-8 max-w-xl text-sm text-muted-foreground">
            {board.tryOnHint}{" "}
            <Link href="/settings" className="underline underline-offset-2">
              Settings
            </Link>{" "}
            ·{" "}
            <Link href="/products" className="underline underline-offset-2">
              Shop
            </Link>
          </p>
        </section>
      )}
    </main>
  );
}
