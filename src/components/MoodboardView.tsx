"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Loader2,
  Share2,
  Sparkles,
} from "lucide-react";
import { api, ApiError, getToken, mediaDisplayUrl } from "@/lib/api";
import type { MoodboardResult, SavedMoodboard, TryOnResult } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

type Props = {
  board: MoodboardResult;
  onBoardUpdate?: (board: MoodboardResult) => void;
  showActions?: boolean;
};

export function MoodboardView({
  board,
  onBoardUpdate,
  showActions = true,
}: Props) {
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(
    board.shareSlug
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/inspo/b/${board.shareSlug}`
      : null,
  );
  const [copied, setCopied] = useState(false);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [tryOnError, setTryOnError] = useState<string | null>(null);
  const [tryOnResult, setTryOnResult] = useState<string | null>(null);

  async function saveBoard() {
    setSaving(true);
    try {
      const saved = await api<SavedMoodboard>("/inspo/moodboards", {
        method: "POST",
        body: { payload: board },
        auth: false,
      });
      const url = `${window.location.origin}${saved.sharePath}`;
      setShareUrl(url);
      onBoardUpdate?.({ ...board, shareSlug: saved.shareSlug });
    } catch (err) {
      setTryOnError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function copyShare() {
    let url = shareUrl;
    if (!url) {
      setSaving(true);
      try {
        const saved = await api<SavedMoodboard>("/inspo/moodboards", {
          method: "POST",
          body: { payload: board },
          auth: false,
        });
        url = `${window.location.origin}${saved.sharePath}`;
        setShareUrl(url);
        onBoardUpdate?.({ ...board, shareSlug: saved.shareSlug });
      } catch (err) {
        setTryOnError(err instanceof Error ? err.message : "Save failed");
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    }
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(board, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `picko-moodboard-${board.aesthetic}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runTryOn() {
    if (!getToken()) {
      window.location.href = `/login?next=${encodeURIComponent("/inspo")}`;
      return;
    }
    setTryOnLoading(true);
    setTryOnError(null);
    setTryOnResult(null);
    try {
      const category =
        board.garmentCategory === "accessory"
          ? "upper_body"
          : board.garmentCategory;
      const data = await api<TryOnResult>("/tryons/inspo", {
        method: "POST",
        body: {
          imageUrl: board.imageUrl,
          category,
        },
      });
      setTryOnResult(data.resultUrl ?? null);
    } catch (err) {
      if (err instanceof ApiError && err.code === "MISSING_FITTINGS") {
        window.location.href = "/settings";
        return;
      }
      setTryOnError(err instanceof Error ? err.message : "Try-on failed");
    } finally {
      setTryOnLoading(false);
    }
  }

  return (
    <section className="picko-rise space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {board.title}
          </h2>
          <p className="mt-2 text-[0.7rem] tracking-[0.16em] text-muted-foreground uppercase">
            Aesthetic · {board.aesthetic}
            {board.garmentCategory ? ` · ${board.garmentCategory.replace("_", " ")}` : ""}
          </p>
          {board.description && (
            <p className="mt-4 text-sm leading-relaxed text-foreground/80">
              {board.description}
            </p>
          )}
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

      {showActions && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-sm"
            onClick={saveBoard}
            disabled={saving}
          >
            {saving ? <Loader2 className="animate-spin" /> : <Share2 />}
            {shareUrl ? "Saved" : "Save & share"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-sm"
            onClick={copyShare}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-sm"
            onClick={exportJson}
          >
            <Download />
            Export JSON
          </Button>
          {board.tryOnSupported && (
            <Button
              type="button"
              className="h-10 rounded-sm bg-[var(--signal)] font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
              onClick={runTryOn}
              disabled={tryOnLoading}
            >
              {tryOnLoading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Trying on…
                </>
              ) : (
                <>
                  <Sparkles />
                  Try on
                </>
              )}
            </Button>
          )}
        </div>
      )}

      {shareUrl && (
        <p className="text-sm text-muted-foreground">
          Share:{" "}
          <a href={shareUrl} className="picko-underline text-foreground break-all">
            {shareUrl}
          </a>
        </p>
      )}

      {tryOnError && (
        <Alert variant="destructive">
          <AlertTitle>Action failed</AlertTitle>
          <AlertDescription>{tryOnError}</AlertDescription>
        </Alert>
      )}

      {tryOnResult && (
        <div className="max-w-md overflow-hidden border border-foreground/10 bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={tryOnResult}
            alt="Inspo try-on result"
            className="w-full object-cover"
          />
          <p className="px-3 py-2.5 text-sm text-muted-foreground">
            Try-on from inspo · {board.tryOnHint}
          </p>
        </div>
      )}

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
                <p className="px-3 py-2.5 text-sm font-medium">{tile.label}</p>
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

      {board.shopMatches?.length > 0 && (
        <div className="border-t border-foreground/10 pt-8">
          <h3 className="font-display text-2xl font-semibold tracking-tight">
            Shop matches
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Pieces in your Picko catalog that fit this vibe.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {board.shopMatches.map((m) => (
              <Link
                key={m.id}
                href={`/products/${m.id}`}
                className="group block overflow-hidden border border-foreground/10 transition hover:border-foreground/30"
              >
                <div className="aspect-[3/4] bg-muted">
                  {m.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.imageUrl}
                      alt={m.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : null}
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-sm font-medium leading-snug">{m.title}</p>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">
                    {m.productType}
                  </p>
                  <p className="text-sm tabular-nums">
                    {formatPrice(m.priceCents, m.currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <p className="max-w-xl text-sm text-muted-foreground">{board.tryOnHint}</p>
    </section>
  );
}
