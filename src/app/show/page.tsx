"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Loader2, Search } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import type { GalleryAesthetic, GalleryFeed } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShowGallery } from "@/components/ShowGallery";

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
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [entering, setEntering] = useState(false);
  const galleryRef = useRef<HTMLElement>(null);
  const feedRef = useRef<GalleryFeed | null>(null);
  const loadPromise = useRef<Promise<GalleryFeed | null> | null>(null);
  const pendingScroll = useRef(false);

  const load = useCallback(
    async (next: GalleryAesthetic | "for-you", q: string) => {
      setError(null);
      const params = new URLSearchParams({ limit: "30" });
      if (next !== "for-you") params.set("aesthetic", next);
      if (q.trim()) params.set("q", q.trim());

      const run = (async () => {
        try {
          const data = await api<GalleryFeed>(
            `/gallery/feed?${params.toString()}`,
          );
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
    },
    [],
  );

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
    setFeed(null);
    feedRef.current = null;
    void load(filter, search);
  }, [filter, search, load]);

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
    const id = requestAnimationFrame(() => scrollToGallery());
    return () => cancelAnimationFrame(id);
  }, [feed]);

  async function enterShow() {
    if (entering) return;
    setEntering(true);
    pendingScroll.current = true;

    let data = feedRef.current;
    if (!data?.items.length) {
      data = (await (loadPromise.current ?? load(filter, search))) ?? null;
    }

    if (!data?.items.length) {
      pendingScroll.current = false;
      setEntering(false);
      return;
    }

    if (galleryRef.current) {
      pendingScroll.current = false;
      scrollToGallery();
    }
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSearch(searchDraft.trim());
  }

  const ready = Boolean(feed && feed.items.length > 0);
  const sourceLabel =
    feed?.source === "unsplash"
      ? "Live from Unsplash"
      : feed
        ? "Seed catalog (set UNSPLASH_ACCESS_KEY)"
        : null;

  return (
    <main className="pb-0">
      <section
        role="button"
        tabIndex={0}
        aria-label="Enter the show gallery"
        onClick={() => void enterShow()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            const tag = (e.target as HTMLElement).tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") {
              return;
            }
            e.preventDefault();
            void enterShow();
          }
        }}
        className="relative z-10 flex max-h-[65svh] cursor-pointer flex-col overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)] focus-visible:ring-offset-2 md:h-[80svh] md:max-h-[80svh]"
      >
        <div className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-4 pt-20 pb-4 md:px-6 md:pt-16 md:pb-0">
          {/* Desktop back link only — mobile uses Picko in the nav */}
          <Link
            href="/"
            onClick={(e) => e.stopPropagation()}
            className="picko-underline mb-6 hidden w-fit shrink-0 items-center gap-2 text-sm text-muted-foreground hover:text-foreground md:inline-flex"
          >
            <ArrowLeft className="size-4" />
            Home
          </Link>

          <div className="picko-rise flex min-h-0 flex-1 flex-col justify-center gap-4 py-2 md:gap-8 md:py-6">
            <header className="flex flex-wrap items-end justify-between gap-6 md:gap-8">
              <div className="max-w-2xl">
                <p className="hidden text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase md:block">
                  Spacery · discovery
                </p>
                <h1 className="font-display text-4xl font-semibold tracking-tight md:mt-2 md:text-6xl">
                  Show room
                </h1>
                <p className="mt-2 max-w-xl text-sm text-foreground/75 md:mt-4 md:text-base md:leading-relaxed md:text-foreground/80">
                  <span className="md:hidden">Swipe rows. Tap to pin.</span>
                  <span className="hidden md:inline">
                    Fashion-first drops from Unsplash — editorial, street,
                    evening, workwear. Scroll the parallax stage, click a frame,
                    pin it straight onto a board.
                  </span>
                </p>
                <p className="mt-4 hidden max-w-lg text-sm leading-relaxed text-muted-foreground md:block">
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
                      Default query is fashion editorial.{" "}
                      <Link
                        href="/login?next=/show"
                        onClick={(e) => e.stopPropagation()}
                        className="picko-underline text-foreground"
                      >
                        Sign in
                      </Link>{" "}
                      to personalize by aesthetic.
                    </>
                  )}
                  {sourceLabel ? (
                    <>
                      {" "}
                      <span className="text-foreground/70">· {sourceLabel}</span>
                    </>
                  ) : null}
                </p>
              </div>

              <div
                className="hidden flex-col items-stretch gap-3 sm:items-end md:flex"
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
                  room later.
                </p>
              </div>
            </header>

            <form
              onSubmit={onSearch}
              onClick={(e) => e.stopPropagation()}
              className="picko-rise-delay-1 flex w-full max-w-xl gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  placeholder="Search fashion…"
                  className="h-11 rounded-sm border-foreground/15 bg-card/50 pl-10"
                  aria-label="Search fashion images"
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                className="h-11 shrink-0 rounded-sm px-4"
              >
                Search
              </Button>
            </form>

            <div className="picko-rise-delay-1 hidden gap-6 border-t border-foreground/10 pt-6 md:grid md:grid-cols-12 md:gap-8">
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
                  Sourcing
                </p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75">
                  Live Unsplash search, fashion-biased. We append “fashion”
                  when your query needs it. URLs stay on their CDN — not R2.
                </p>
              </div>
              <div className="md:col-span-4">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Cut the feed
                </p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75">
                  Pick an aesthetic, search a vibe, or leave{" "}
                  <span className="text-foreground">For you</span> on.
                </p>
              </div>
            </div>

            <div
              className="picko-rise-delay-2 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {AESTHETICS.map((a) => {
                const active = filter === a.value;
                return (
                  <button
                    key={a.value}
                    type="button"
                    onClick={() => setFilter(a.value)}
                    className={`h-9 shrink-0 rounded-sm border px-3 text-sm transition ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-foreground/15 hover:border-foreground/40"
                    }`}
                  >
                    {a.label}
                  </button>
                );
              })}
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft("");
                    setSearch("");
                  }}
                  className="h-9 shrink-0 rounded-sm border border-foreground/15 px-3 text-sm text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                >
                  Clear
                </button>
              ) : null}
            </div>

            {feed?.query ? (
              <p className="hidden text-xs text-muted-foreground md:block">
                Query · <span className="text-foreground/80">{feed.query}</span>
              </p>
            ) : null}

            {error && (
              <Alert
                variant="destructive"
                onClick={(e) => e.stopPropagation()}
              >
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>

          <div className="picko-rise-delay-3 mt-3 flex shrink-0 flex-col items-center gap-1.5 pb-2 pt-2 md:mt-auto md:gap-2 md:pb-6 md:pt-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void enterShow();
              }}
              disabled={entering || Boolean(error)}
              className="group inline-flex flex-col items-center gap-1.5 text-foreground/70 transition hover:text-foreground disabled:opacity-60 md:gap-2"
            >
              <span className="text-[0.65rem] font-semibold tracking-[0.18em] uppercase md:text-[0.7rem]">
                {entering
                  ? "Loading…"
                  : ready
                    ? "Enter"
                    : "Loading…"}
              </span>
              {entering || !ready ? (
                <Loader2 className="size-4 animate-spin text-[var(--signal)] md:size-5" />
              ) : (
                <ArrowDown className="size-4 animate-bounce text-[var(--signal)] md:size-5" />
              )}
            </button>
          </div>
        </div>
      </section>

      {ready && (
        <section ref={galleryRef} id="show-gallery" className="scroll-mt-14">
          <ShowGallery
            items={feed!.items}
            search={search || undefined}
            aestheticLabel={
              feed!.aesthetic === "mixed" ? undefined : feed!.aesthetic
            }
          />
        </section>
      )}
    </main>
  );
}
