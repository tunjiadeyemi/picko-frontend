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
    try {
      const contentType = file.type || "image/jpeg";
      const { key, uploadUrl } = await api<{ key: string; uploadUrl: string }>(
        "/storage/presign-upload",
        {
          method: "POST",
          body: { kind: "fittings", contentType },
        },
      );
      await uploadToPresignedUrl(uploadUrl, file);
      const updated = await api<Profile>("/profiles/me/fittings", {
        method: "PATCH",
        body: { fittingsObjectKey: key },
      });
      const me = await api<Profile>("/profiles/me");
      setProfile(me);
      setPreview(me.fittingsImageUrl);
      setFile(null);
      setMessage("Fittings photo saved. You can try on any product now.");
      void updated;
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

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="font-[family-name:var(--font-display)] text-3xl">
            Settings
          </CardTitle>
          <CardDescription>
            Upload one fittings photo. Picko reuses it for every try-on — no
            per-product uploads.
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

          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Well-lit, front-facing</li>
            <li>Full torso or full body</li>
            <li>Plain background works best</li>
          </ul>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fittings">Fittings photo</Label>
              <Input
                id="fittings"
                type="file"
                accept="image/*"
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
