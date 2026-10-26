"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, Loader2, Sparkles } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import type { Profile, TryOnResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Props = {
  imageUrl: string;
  category?: string;
  nextPath?: string;
  compact?: boolean;
};

const signalBtn =
  "h-9 rounded-sm bg-[var(--signal)] px-3 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]";

export function InspoTryOnButton({
  imageUrl,
  category,
  nextPath = "/inspo",
  compact = true,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [hasFittings, setHasFittings] = useState(false);
  const [fittingsPending, setFittingsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!getToken()) {
        setChecking(false);
        return;
      }
      try {
        const me = await api<Profile>("/auth/me");
        setSignedIn(true);
        const clean =
          !!me.fittingsObjectKey && me.fittingsScanStatus === "clean";
        setHasFittings(clean);
        setFittingsPending(
          !!me.fittingsObjectKey && me.fittingsScanStatus !== "clean",
        );
      } catch {
        setSignedIn(false);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  async function runTryOn() {
    setLoading(true);
    setError(null);
    setResultUrl(null);
    try {
      const data = await api<TryOnResult>("/tryons/inspo", {
        method: "POST",
        body: { imageUrl, category },
      });
      setResultUrl(data.resultUrl ?? null);
    } catch (err) {
      if (err instanceof ApiError && err.code === "MISSING_FITTINGS") {
        window.location.href = "/settings";
        return;
      }
      setError(err instanceof Error ? err.message : "Try-on failed");
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <Button type="button" variant="outline" className="h-9 rounded-sm" disabled>
        <Loader2 className="animate-spin" />
        {compact ? "…" : "Checking…"}
      </Button>
    );
  }

  if (!signedIn) {
    return (
      <Button asChild className={signalBtn}>
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
          Sign in to try on
        </Link>
      </Button>
    );
  }

  if (!hasFittings) {
    return (
      <Button asChild className={signalBtn}>
        <Link href="/settings">
          <Camera />
          {fittingsPending ? "Fittings pending" : "Add fittings"}
        </Link>
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        onClick={runTryOn}
        disabled={loading || !imageUrl}
        className={signalBtn}
      >
        {loading ? (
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
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Try-on failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {resultUrl && (
        <div className="max-w-xs overflow-hidden border border-foreground/10 bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resultUrl}
            alt="Try-on result"
            className="w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}
