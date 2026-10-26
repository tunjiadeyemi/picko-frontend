"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, Loader2, Sparkles } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import type { Profile, TryOnResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

type Props = {
  productId: string;
};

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
      <Button size="lg" disabled>
        <Loader2 className="animate-spin" />
        Checking…
      </Button>
    );
  }

  if (!signedIn) {
    return (
      <Button asChild size="lg">
        <Link href={`/login?next=/products/${productId}`}>Sign in to try on</Link>
      </Button>
    );
  }

  if (!hasFittings) {
    return (
      <div className="space-y-2">
        <Button
          asChild
          size="lg"
          variant="secondary"
          className="bg-accent text-accent-foreground hover:bg-accent/90"
        >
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
      <Button type="button" size="lg" onClick={runTryOn} disabled={loading}>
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
        <Card className="max-w-md overflow-hidden py-0">
          <CardContent className="p-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resultUrl}
              alt="Try-on result"
              className="w-full object-cover"
            />
          </CardContent>
          <CardHeader className="py-3">
            <CardDescription>Your fittings photo + this product</CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
