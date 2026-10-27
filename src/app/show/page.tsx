"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Loader2 } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import type { GalleryAesthetic, GalleryFeed } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ParallaxScroll } from "@/components/ParallaxScroll";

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
  const [entering, setEntering] = useState(false);
  const galleryRef = useRef<HTMLElement>(null);
  const feedRef = useRef<GalleryFeed | null>(null);
  const loadPromise = useRef<Promise<GalleryFeed | null> | null>(null);
  const pendingScroll = useRef(false);

  const load = useCallback(async (next: GalleryAesthetic | "for-you") => {
    setError(null);
    const q =
      next === "for-you"
        ? "/gallery/feed?limit=36"
        : `/gallery/feed?limit=36&aesthetic=${encodeURIComponent(next)}`;

    const run = (async () => {
      try {
        const data = await api<GalleryFeed>(q);
        setFeed(data);
        feedRef.current = data;
        return data;
      } catch (err) {
        setFeed(null);
        feedRef.current = null;
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Could not load the show",
        );
        return null;
      }
    })();

    loadPromise.current = run;
    return run;
  }, []);

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
    setFeed(null);
    feedRef.current = null;
    void load(filter);
  }, [filter, load]);

  function scrollToGallery() {
    galleryRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    window.setTimeout(() => setEntering(false), 700);
  }

  useEffect(() => {
    if (!pendingScroll.current || !feed?.items.length) return;
    pendingScroll.current = false;
    // Wait a frame so ParallaxScroll is in the DOM
    const id = requestAnimationFrame(() => scrollToGallery());
    return () => cancelAnimationFrame(id);
  }, [feed]);

  async function enterShow() {
    if (entering) return;
    setEntering(true);
    pendingScroll.current = true;

    let data = feedRef.current;
    if (!data?.items.length) {
      data = (await (loadPromise.current ?? load(filter))) ?? null;
    }

    if (!data?.items.length) {
      pendingScroll.current = false;
      setEntering(false);
      return;
    }

    // Already mounted from a prior load
    if (galleryRef.current) {
      pendingScroll.current = false;
      scrollToGallery();
    }
  }

  const ready = Boolean(feed && feed.items.length > 0);

  return (
    <main className="pb-0">
      <section
        role="button"
        tabIndex={0}
        aria-label="Enter the show gallery"
        onClick={() => void enterShow()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            void enterShow();
          }
        }}
        className="relative z-10 flex min-h-[80svh] cursor-pointer flex-col outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)] focus-visible:ring-offset-2"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-12 md:px-6 md:pt-16">
          <Link
            href="/"
            onClick={(e) => e.stopPropagation()}
            className="picko-underline mb-8 inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Home
          </Link>

          <div className="picko-rise flex flex-1 flex-col justify-center gap-12 py-8 md:gap-16 md:py-10">
            <header className="flex flex-wrap items-end justify-between gap-8">
              <div className="max-w-2xl">
                <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Spacery · discovery
                </p>
                <h1 className="font-display mt-3 text-5xl font-semibold tracking-tight md:text-7xl">
                  The show
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-foreground/80 md:text-lg">
                  A living drop of references — Unsplash, stock, brand texture,
                  public art. Scroll the parallax stage, click a frame, pin it
                  straight onto a board.
                </p>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground">
                  {signedIn ? (
                    <>
                      Your cut follows{" "}
                      <Link
                        href="/settings"
                        onClick={(e) => e.stopPropagation()}
                        className="picko-underline text-foreground"
                      >
                        gallery aesthetic
                      </Link>
                      {feed?.personalized
                        ? ` · tuned to ${feed.aesthetic}`
                        : " — or we infer it from boards you’ve saved"}
                      .
                    </>
                  ) : (
                    <>
                      Anonymous feed is mixed.{" "}
                      <Link
                        href="/login?next=/show"
                        onClick={(e) => e.stopPropagation()}
                        className="picko-underline text-foreground"
                      >
                        Sign in
                      </Link>{" "}
                      to personalize the sourcing.
                    </>
                  )}
                </p>
              </div>

              <div
                className="flex flex-col items-stretch gap-3 sm:items-end"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  asChild
                  className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
                >
                  <Link href="/inspo">New board</Link>
                </Button>
                <p className="max-w-[14rem] text-right text-xs leading-relaxed text-muted-foreground">
                  Prefer to build first? Start empty and pull from the show
                  later.
                </p>
              </div>
            </header>

            <div className="picko-rise-delay-1 grid gap-10 border-t border-foreground/10 pt-10 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-4">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  How it moves
                </p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75">
                  Four columns drift at different speeds. The crop is
                  intentional — lean in, then pin what catches.
                </p>
              </div>
              <div className="md:col-span-4">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  What you pin
                </p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75">
                  Every tile is a URL, not a upload to R2. Boards stay yours;
                  the show stays a catalog.
                </p>
              </div>
              <div className="md:col-span-4">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Cut the feed
                </p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75">
                  Pick an aesthetic below, or leave{" "}
                  <span className="text-foreground">For you</span> on for the
                  personalized mix.
                </p>
              </div>
            </div>

            <div
              className="picko-rise-delay-2 flex flex-wrap gap-2"
              onClick={(e) => e.stopPropagation()}
            >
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
              <Alert
                variant="destructive"
                onClick={(e) => e.stopPropagation()}
              >
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>

          <div className="picko-rise-delay-3 mt-auto flex flex-col items-center gap-3 pb-10 pt-8">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void enterShow();
              }}
              disabled={entering || Boolean(error)}
              className="group inline-flex flex-col items-center gap-2 text-foreground/70 transition hover:text-foreground disabled:opacity-60"
            >
              <span className="text-[0.7rem] font-semibold tracking-[0.18em] uppercase">
                {entering
                  ? "Loading the drop…"
                  : ready
                    ? "Click anywhere to enter"
                    : "Preparing the drop…"}
              </span>
              {entering || !ready ? (
                <Loader2 className="size-5 animate-spin text-[var(--signal)]" />
              ) : (
                <ArrowDown className="size-5 animate-bounce text-[var(--signal)]" />
              )}
            </button>
          </div>
        </div>
      </section>

      {ready && (
        <section ref={galleryRef} id="show-gallery" className="scroll-mt-14">
          <ParallaxScroll items={feed!.items} />
        </section>
      )}
    </main>
  );
}
