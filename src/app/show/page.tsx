"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Loader2, Pin } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import type { GalleryAesthetic, GalleryFeed, GalleryItem } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const AESTHETICS: { value: GalleryAesthetic | "for-you"; label: string }[] = [
  { value: "for-you", label: "For you" },
  { value: "minimal", label: "Minimal" },
  { value: "glam", label: "Glam" },
  { value: "street", label: "Street" },
  { value: "romantic", label: "Romantic" },
  { value: "office", label: "Office" },
  { value: "evening", label: "Evening" },
];

export default function ShowPage() {
  const [feed, setFeed] = useState<GalleryFeed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<GalleryAesthetic | "for-you">("for-you");
  const [signedIn, setSignedIn] = useState(false);

  const load = useCallback(async (next: GalleryAesthetic | "for-you") => {
    setError(null);
    setFeed(null);
    try {
      const q =
        next === "for-you"
          ? "/gallery/feed?limit=36"
          : `/gallery/feed?limit=36&aesthetic=${encodeURIComponent(next)}`;
      const data = await api<GalleryFeed>(q);
      setFeed(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not load the show",
      );
    }
  }, []);

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
    void load(filter);
  }, [filter, load]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <Link
        href="/"
        className="picko-underline mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Home
      </Link>

      <header className="picko-rise flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Spacery
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight md:text-5xl">
            The show
          </h1>
          <p className="mt-3 max-w-md text-sm text-muted-foreground leading-relaxed">
            URL-sourced drops — Unsplash, stock, brand refs, public art. Pin
            anything into a new board.
            {signedIn ? (
              <>
                {" "}
                Your feed follows{" "}
                <Link href="/settings" className="picko-underline text-foreground">
                  gallery aesthetic
                </Link>
                {feed?.personalized
                  ? ` · ${feed.aesthetic}`
                  : " (or boards you’ve saved)"}.
              </>
            ) : (
              <> Sign in to personalize.</>
            )}
          </p>
        </div>
        <Button
          asChild
          className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
        >
          <Link href="/inspo">New board</Link>
        </Button>
      </header>

      <div className="picko-rise-delay-1 mt-8 flex flex-wrap gap-2">
        {AESTHETICS.map((a) => {
          const active = filter === a.value;
          return (
            <button
              key={a.value}
              type="button"
              onClick={() => setFilter(a.value)}
              className={`h-9 rounded-sm border px-3 text-sm transition ${
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/15 hover:border-foreground/40"
              }`}
            >
              {a.label}
            </button>
          );
        })}
      </div>

      {error && (
        <Alert variant="destructive" className="mt-8">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!feed && !error && (
        <p className="mt-16 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading drops…
        </p>
      )}

      {feed && feed.items.length === 0 && (
        <p className="mt-16 text-muted-foreground">Nothing in this cut yet.</p>
      )}

      {feed && feed.items.length > 0 && (
        <ul className="picko-rise-delay-2 mt-10 columns-2 gap-3 md:columns-3 md:gap-4 lg:columns-4">
          {feed.items.map((item, i) => (
            <ShowTile key={item.id} item={item} index={i} />
          ))}
        </ul>
      )}
    </main>
  );
}

function ShowTile({ item, index }: { item: GalleryItem; index: number }) {
  const pinHref = `/inspo?url=${encodeURIComponent(item.imageUrl)}&title=${encodeURIComponent(item.title)}`;
  const tall = index % 5 === 1 || index % 7 === 3;

  return (
    <li className="mb-3 break-inside-avoid md:mb-4">
      <article className="group relative overflow-hidden border border-foreground/10 bg-card/30 transition hover:border-foreground/25">
        <div className={`relative bg-muted/50 ${tall ? "aspect-[3/4]" : "aspect-[4/5]"}`}>
          <Image
            src={item.imageUrl}
            alt={item.title}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        </div>
        <div className="flex items-start justify-between gap-2 border-t border-foreground/10 px-2.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium tracking-tight">
              {item.title}
            </p>
            <p className="mt-0.5 truncate text-[0.65rem] tracking-[0.1em] text-muted-foreground uppercase">
              {item.credit} · {item.sourceType}
            </p>
          </div>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-8 shrink-0 rounded-sm px-2"
          >
            <Link href={pinHref} title="Pin to a new board">
              <Pin className="size-3.5" />
              <span className="sr-only md:not-sr-only md:ml-1">Pin</span>
            </Link>
          </Button>
        </div>
      </article>
    </li>
  );
}
