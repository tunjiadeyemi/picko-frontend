"use client";

import { FormEvent, Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Link2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { api, ApiError, getToken, mediaDisplayUrl } from "@/lib/api";
import type {
  MoodboardResult,
  Profile,
  ResolveResult,
  SavedMoodboard,
} from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PricingModal } from "@/components/PricingModal";
import {
  FREE_MAX_REFERENCES,
  maxReferences,
  referencesAtCap,
} from "@/lib/pricing";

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

function clipTitle(title: string | null | undefined): string | undefined {
  if (!title) return undefined;
  const t = title.trim();
  if (!t) return undefined;
  return t.length > 200 ? `${t.slice(0, 197).trimEnd()}…` : t;
}

export default function InspoPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
        </main>
      }
    >
      <InspoPageInner />
    </Suspense>
  );
}

function InspoPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pinFromShow = useRef(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState<"classic" | "ai" | null>(null);
  const [resolving, setResolving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refs, setRefs] = useState<RefDraft[]>([]);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricingFeature, setPricingFeature] = useState("AI moodboards");
  const [isPro, setIsPro] = useState(false);
  const [pendingSlides, setPendingSlides] = useState<{
    resolve: ResolveResult;
    slides: string[];
    /** Multi-select — order matches tap order */
    selected: string[];
  } | null>(null);

  const canBuild = refs.length > 0;
  const refCap = maxReferences(isPro);
  const atRefCap = referencesAtCap(refs.length, isPro);
  const refSlotsLeft = Number.isFinite(refCap)
    ? Math.max(0, refCap - refs.length)
    : Number.POSITIVE_INFINITY;

  function openProForRefs() {
    setPricingFeature("Unlimited references");
    setPricingOpen(true);
  }

  useEffect(() => {
    if (!getToken()) {
      setIsPro(false);
      return;
    }
    void api<Profile>("/auth/me")
      .then((me) => setIsPro(me.plan === "pro"))
      .catch(() => setIsPro(false));
  }, []);

  useEffect(() => {
    const pinUrl = searchParams.get("url")?.trim();
    if (!pinUrl || pinFromShow.current) return;
    pinFromShow.current = true;
    setUrl(pinUrl);
    setResolving(true);
    setError(null);
    void (async () => {
      try {
        const { resolvedRes, list, primary } = await resolveUrl(pinUrl);
        const titled = searchParams.get("title")?.trim();
        if (titled) {
          resolvedRes.title = titled;
        }
        if (list.length > 1) {
          setPendingSlides({
            resolve: resolvedRes,
            slides: list,
            selected: [primary],
          });
        } else {
          addRef(resolvedRes, primary, list);
          setUrl("");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn’t pin that image");
      } finally {
        setResolving(false);
      }
    })();
    // resolveUrl / addRef are stable enough for one-shot deep link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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
    setError(null);
    setPendingSlides(null);
    try {
      const { resolvedRes, list, primary } = await resolveUrl(url);
      if (list.length > 1) {
        setPendingSlides({
          resolve: resolvedRes,
          slides: list,
          selected: [primary],
        });
      } else {
        addRef(resolvedRes, primary, list);
        setUrl("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setResolving(false);
    }
  }

  function addRef(
    resolvedRes: ResolveResult,
    selected: string,
    slides: string[],
  ) {
    setRefs((prev) => {
      if (referencesAtCap(prev.length, isPro)) {
        if (!isPro) openProForRefs();
        setError(
          isPro
            ? "Reference limit reached"
            : `Free plans allow ${FREE_MAX_REFERENCES} references. Upgrade to Pro for unlimited.`,
        );
        return prev;
      }
      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          imageUrl: selected,
          title: resolvedRes.title,
          source: resolvedRes.source,
          slides,
          selected,
        },
      ];
    });
  }

  function togglePendingSlide(src: string) {
    setPendingSlides((p) => {
      if (!p) return p;
      const has = p.selected.includes(src);
      if (has) {
        // Keep at least one selected
        if (p.selected.length <= 1) return p;
        return { ...p, selected: p.selected.filter((s) => s !== src) };
      }
      if (Number.isFinite(refSlotsLeft) && p.selected.length >= refSlotsLeft) {
        if (!isPro) {
          openProForRefs();
          setError(
            `Free plans allow ${FREE_MAX_REFERENCES} references. Upgrade to Pro for unlimited.`,
          );
        } else {
          setError("Reference limit reached");
        }
        return p;
      }
      setError(null);
      return { ...p, selected: [...p.selected, src] };
    });
  }

  function selectAllPendingSlides() {
    if (!pendingSlides) return;
    if (atRefCap) {
      if (!isPro) openProForRefs();
      setError(
        isPro
          ? "Reference limit reached"
          : `Free plans allow ${FREE_MAX_REFERENCES} references. Upgrade to Pro for unlimited.`,
      );
      return;
    }
    setError(null);
    const next = Number.isFinite(refSlotsLeft)
      ? pendingSlides.slides.slice(0, refSlotsLeft)
      : pendingSlides.slides;
    setPendingSlides({ ...pendingSlides, selected: next });
  }

  function confirmPendingSlides() {
    if (!pendingSlides || !pendingSlides.selected.length) return;
    if (atRefCap) {
      if (!isPro) openProForRefs();
      setError(
        isPro
          ? "Reference limit reached"
          : `Free plans allow ${FREE_MAX_REFERENCES} references. Upgrade to Pro for unlimited.`,
      );
      return;
    }
    const chosen = Number.isFinite(refSlotsLeft)
      ? pendingSlides.selected.slice(0, refSlotsLeft)
      : pendingSlides.selected;
    const { resolve: resolvedRes, slides } = pendingSlides;
    setRefs((prev) => [
      ...prev,
      ...chosen.map((src) => ({
        id: crypto.randomUUID(),
        imageUrl: src,
        title: resolvedRes.title,
        source: resolvedRes.source,
        slides,
        selected: src,
      })),
    ]);
    if (
      Number.isFinite(refSlotsLeft) &&
      pendingSlides.selected.length > refSlotsLeft
    ) {
      setError(
        `Added ${refSlotsLeft} slide${refSlotsLeft === 1 ? "" : "s"} (free max ${FREE_MAX_REFERENCES} — Pro is unlimited)`,
      );
      openProForRefs();
    }
    setPendingSlides(null);
    setUrl("");
  }

  async function openBoardDraft(mood: MoodboardResult) {
    const editKey = crypto.randomUUID();
    const payload = { ...mood, editKey };
    const saved = await api<SavedMoodboard>("/inspo/moodboards/draft", {
      method: "POST",
      body: { payload },
      auth: false,
    });
    router.push(
      `/boards/${saved.shareSlug}?k=${encodeURIComponent(editKey)}`,
    );
  }

  async function buildBoard(useAi: boolean) {
    if (!refs.length) return;
    if (useAi && !isPro) {
      setPricingFeature("AI moodboards");
      setPricingOpen(true);
      return;
    }
    if (refs.length > FREE_MAX_REFERENCES && !isPro) {
      openProForRefs();
      return;
    }
    setLoading(useAi ? "ai" : "classic");
    setError(null);
    try {
      const needsAuth = useAi || refs.length > FREE_MAX_REFERENCES;
      if (needsAuth && !getToken()) {
        openProForRefs();
        setLoading(null);
        return;
      }
      const mood = await api<MoodboardResult>("/inspo/moodboard", {
        method: "POST",
        auth: needsAuth,
        body: {
          title: clipTitle(refs[0]?.title),
          source: refs[0]?.source,
          useAi: useAi || undefined,
          references: refs.map((r) => ({
            imageUrl: r.selected,
            title: clipTitle(r.title),
            source: r.source,
          })),
        },
      });
      await openBoardDraft(mood);
    } catch (err) {
      if (err instanceof ApiError && err.code === "PRO_REQUIRED") {
        const msg = err.message.toLowerCase();
        setPricingFeature(
          msg.includes("reference")
            ? "Unlimited references"
            : "AI moodboards",
        );
        setPricingOpen(true);
      } else if (err instanceof ApiError) setError(err.message);
      else setError(err instanceof Error ? err.message : "Build failed");
      setLoading(null);
    }
  }

  async function addFromFile(file: File | null) {
    if (!file) return;
    if (atRefCap) {
      if (!isPro) openProForRefs();
      setError(
        isPro
          ? "Reference limit reached"
          : `Free plans allow ${FREE_MAX_REFERENCES} references. Upgrade to Pro for unlimited.`,
      );
      return;
    }
    if (file.size > 8_000_000) {
      setError("Image must be 8MB or smaller");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const mime = file.type || "image/jpeg";
      const dataUrl = `data:${mime};base64,${btoa(binary)}`;
      const title = file.name.replace(/\.[^.]+$/, "") || "Upload";
      setRefs((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          imageUrl: dataUrl,
          title,
          source: "image",
          slides: [dataUrl],
          selected: dataUrl,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const pendingIsCarousel = useMemo(
    () => (pendingSlides?.slides.length ?? 0) > 1,
    [pendingSlides],
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <Link
        href="/"
        className="picko-underline mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Home
      </Link>

      <header className="picko-rise">
        <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--signal)] uppercase">
          New board
        </p>
        <h1 className="font-display mt-3 text-5xl font-semibold tracking-tight md:text-6xl">
          Collect references
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground leading-relaxed">
          Paste links or upload photos. When you’re ready, generate opens the
          board editor — save to your library when you’re signed in.
        </p>
      </header>

      <form
        onSubmit={onResolve}
        className="picko-rise-delay-1 mt-10 space-y-5 border-t border-foreground/10 pt-8"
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
        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            type="submit"
            disabled={resolving || !url.trim() || atRefCap}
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
            className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm border border-foreground/20 px-4 text-sm font-medium hover:bg-foreground/5 ${
              atRefCap || uploading ? "pointer-events-none opacity-50" : ""
            }`}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {uploading ? "Uploading…" : "Upload"}
            <input
              id="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              disabled={atRefCap || uploading}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                e.target.value = "";
                void addFromFile(f);
              }}
            />
          </Label>
          {atRefCap && !isPro && (
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-sm"
              onClick={openProForRefs}
            >
              Unlock unlimited · Pro
            </Button>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Couldn’t continue</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </form>

      {pendingIsCarousel && pendingSlides && (
        <section className="mt-8 space-y-4 border border-foreground/10 bg-card/40 p-4 md:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold tracking-wide uppercase">
                Pick slides
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                This post has {pendingSlides.slides.length} images. Select one
                or more ({pendingSlides.selected.length} selected
                {Number.isFinite(refSlotsLeft) && refs.length > 0
                  ? ` · ${refSlotsLeft} slot${refSlotsLeft === 1 ? "" : "s"} left`
                  : isPro
                    ? ""
                    : ` · free max ${FREE_MAX_REFERENCES}`}
                ).
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-sm"
              onClick={selectAllPendingSlides}
              disabled={atRefCap}
            >
              Select all
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pendingSlides.slides.map((src, i) => {
              const active = pendingSlides.selected.includes(src);
              const order = pendingSlides.selected.indexOf(src);
              return (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => togglePendingSlide(src)}
                  aria-pressed={active}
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
                  {active && (
                    <span className="absolute right-2 top-2 flex size-6 items-center justify-center bg-[var(--signal)] text-[0.7rem] font-bold text-white">
                      {order + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={confirmPendingSlides}
              disabled={!pendingSlides.selected.length || atRefCap}
              className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white"
            >
              <Plus />
              {pendingSlides.selected.length <= 1
                ? "Add this slide"
                : `Add ${pendingSlides.selected.length} slides`}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-sm"
              onClick={() => {
                setPendingSlides(null);
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </section>
      )}

      {refs.length > 0 && (
        <section className="mt-10 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-foreground/10 pt-8">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                References (
                {isPro
                  ? refs.length
                  : `${refs.length}/${FREE_MAX_REFERENCES}`}
                )
              </h2>
              <p className="text-sm text-muted-foreground">
                Mix URL and uploaded refs, then open the board editor
                {isPro
                  ? " — Pro: unlimited."
                  : ` — free max ${FREE_MAX_REFERENCES}, Pro is unlimited.`}
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                onClick={() => void buildBoard(false)}
                disabled={!canBuild || !!loading}
                className="h-11 w-full rounded-sm bg-foreground px-5 font-semibold tracking-wide uppercase text-background hover:bg-foreground/90 sm:w-auto"
              >
                {loading === "classic" ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Opening…
                  </>
                ) : (
                  "Open Board"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void buildBoard(true)}
                disabled={!canBuild || !!loading}
                className="h-11 w-full rounded-sm border-foreground/20 px-5 font-semibold tracking-wide uppercase sm:w-auto"
              >
                {loading === "ai" ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Opening…
                  </>
                ) : (
                  <>
                    <Sparkles />
                    Generate with AI
                    {!isPro && (
                      <span className="ml-1 text-[0.65rem] font-semibold tracking-wide opacity-70">
                        Pro
                      </span>
                    )}
                  </>
                )}
              </Button>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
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
                  <button
                    type="button"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      setRefs((prev) => prev.filter((x) => x.id !== r.id))
                    }
                  >
                    <Trash2 className="size-3" />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PricingModal
        open={pricingOpen}
        onOpenChange={setPricingOpen}
        featureLabel={pricingFeature}
      />
    </main>
  );
}
