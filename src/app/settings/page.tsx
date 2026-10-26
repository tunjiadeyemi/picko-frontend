"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Upload } from "lucide-react";
import { api, getToken, uploadToPresignedUrl } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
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

const MAX_BYTES = 8_000_000;

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      if (!getToken()) {
        window.location.href = "/login?next=/settings";
        return;
      }
      try {
        const me = await api<Profile>("/profiles/me");
        if (me.role !== "customer") {
          setMessage("Settings are for customer accounts.");
          setError(true);
          setReady(true);
          return;
        }
        setProfile(me);
        setPreview(me.fittingsImageUrl);
        setReady(true);
      } catch {
        window.location.href = "/login?next=/settings";
      }
    })();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || !profile) return;
    setLoading(true);
    setMessage(null);
    setError(false);

    if (file.size > MAX_BYTES) {
      setLoading(false);
      setError(true);
      setMessage("Image must be 8MB or smaller");
      return;
    }

    try {
      const contentType = file.type || "image/jpeg";
      const contentLength = file.size;
      const { key, uploadUrl } = await api<{ key: string; uploadUrl: string }>(
        "/storage/presign-upload",
        {
          method: "POST",
          body: { kind: "fittings", contentType, contentLength },
        },
      );
      await uploadToPresignedUrl(uploadUrl, file);
      await api("/storage/uploads/complete", {
        method: "POST",
        body: { kind: "fittings", key, contentType, contentLength },
      });
      const me = await api<Profile>("/profiles/me/fittings", {
        method: "PATCH",
        body: { fittingsObjectKey: key },
      });
      setProfile(me);
      setPreview(me.fittingsImageUrl);
      setFile(null);
      setMessage(
        me.fittingsScanStatus === "clean"
          ? "Fittings photo saved. You can try on products now."
          : "Fittings photo saved. Validation pending — try-on unlocks when clean.",
      );
    } catch (err) {
      setError(true);
      setMessage(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-muted-foreground">
        Loading…
      </main>
    );
  }

  if (error && !profile) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      </main>
    );
  }

  const scanLabel = profile?.fittingsScanStatus;

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="font-[family-name:var(--font-display)] text-3xl">
            Settings
          </CardTitle>
          <CardDescription>
            Upload one fittings photo (max 8MB). Virtual try-on uses this photo
            for clothing only (tops, bottoms, dresses).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="overflow-hidden rounded-xl border bg-muted">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt="Your fittings photo"
                className="aspect-[3/4] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center text-sm text-muted-foreground">
                No fittings photo yet
              </div>
            )}
          </div>

          {scanLabel && (
            <p className="text-sm text-muted-foreground">
              Scan status: <span className="font-medium">{scanLabel}</span>
            </p>
          )}

          <div className="space-y-2 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
            <p className="font-medium text-foreground">
              Best fittings photo
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
              <li>
                Stand facing the camera, full torso visible (head to hips or
                full body)
              </li>
              <li>
                Arms slightly away from your sides so sleeves and waist are
                clear
              </li>
              <li>
                Even lighting, plain background — avoid harsh shadows and
                busy rooms
              </li>
              <li>
                Wear simple, fitted clothes (not bulky coats or loose layers)
              </li>
              <li>
                One person only — no group shots, mirrors, or heavy cropping
              </li>
            </ul>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fittings">Fittings photo</Label>
              <Input
                id="fittings"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                required={!preview}
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  if (f) setPreview(URL.createObjectURL(f));
                }}
              />
            </div>
            {message && (
              <Alert variant={error ? "destructive" : "default"}>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={loading || !file}>
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Upload />
                  {preview && !file
                    ? "Replace fittings photo"
                    : "Save fittings photo"}
                </>
              )}
            </Button>
          </form>

          <Button
            variant="ghost"
            size="sm"
            asChild
            className="px-0 text-muted-foreground"
          >
            <Link href="/products">
              <ArrowLeft />
              Back to shop
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
