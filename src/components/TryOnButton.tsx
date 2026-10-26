"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, Loader2, Sparkles } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import type { Profile, TryOnResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Props = {
  productId: string;
};

const signalBtn =
  "h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]";

export function TryOnButton({ productId }: Props) {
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

  if (checking) {
    return (
      <Button size="lg" disabled className="h-11 rounded-sm">
        <Loader2 className="animate-spin" />
        Checking…
      </Button>
    );
  }

  if (!signedIn) {
    return (
      <Button asChild size="lg" className={signalBtn}>
        <Link href={`/login?next=/products/${productId}`}>Sign in to try on</Link>
      </Button>
    );
  }

  if (!hasFittings) {
    return (
      <div className="space-y-2">
        <Button asChild size="lg" className={signalBtn}>
          <Link href="/settings">
            <Camera />
            {fittingsPending
              ? "Fittings still validating — check Settings"
              : "Add fittings photo in Settings"}
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          {fittingsPending
            ? "Try-on unlocks after the fittings photo is validated."
            : "Required once — then you can try on any product."}
        </p>
      </div>
    );
  }

  async function runTryOn() {
    setLoading(true);
    setError(null);
    setResultUrl(null);
    try {
      const data = await api<TryOnResult>("/tryons", {
        method: "POST",
        body: { productId },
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

  return (
    <div className="space-y-4">
      <Button
        type="button"
        size="lg"
        onClick={runTryOn}
        disabled={loading}
        className={signalBtn}
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin" />
            Generating try-on… (may take 1–2 min)
          </>
        ) : (
          <>
            <Sparkles />
            Try it on
          </>
        )}
      </Button>
      {error && (
        <Alert variant="destructive" className="max-w-md">
          <AlertTitle>Try-on failed</AlertTitle>
          <AlertDescription>
            {error}
            <span className="mt-1 block text-muted-foreground">
              If the Hugging Face Space is cold or queued, wait and retry.
            </span>
          </AlertDescription>
        </Alert>
      )}
      {resultUrl && (
        <div className="max-w-md overflow-hidden border border-foreground/10 bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resultUrl}
            alt="Try-on result"
            className="w-full object-cover"
          />
          <p className="px-3 py-2.5 text-sm text-muted-foreground">
            Your fittings photo + this product
          </p>
        </div>
      )}
    </div>
  );
}
