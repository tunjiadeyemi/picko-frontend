"use client";

import Link from "next/link";
import { useState } from "react";
import { Camera, Loader2, Sparkles } from "lucide-react";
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
  signedIn: boolean;
  hasFittings: boolean;
};

export function TryOnButton({ productId, signedIn, hasFittings }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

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
        <Button asChild size="lg" variant="secondary" className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Link href="/settings">
            <Camera />
            Add fittings photo in Settings
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          Required once — then you can try on any product.
        </p>
      </div>
    );
  }

  async function runTryOn() {
    setLoading(true);
    setError(null);
    setResultUrl(null);
    try {
      const res = await fetch("/api/try-on", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "MISSING_FITTINGS") {
          window.location.href = "/settings";
          return;
        }
        throw new Error(data.error || "Try-on failed");
      }
      setResultUrl(data.resultImageUrl);
    } catch (err) {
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
            <img src={resultUrl} alt="Try-on result" className="w-full object-cover" />
          </CardContent>
          <CardHeader className="py-3">
            <CardDescription>Your fittings photo + this product</CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
