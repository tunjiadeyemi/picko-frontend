"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = "/login?next=/settings";
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setProfile(data);
      setPreview(data?.fittings_image_url ?? null);
      setReady(true);
    })();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || !profile) return;
    setLoading(true);
    setMessage(null);
    setError(false);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/fittings.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("fittings")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadError) {
      setLoading(false);
      setError(true);
      setMessage(uploadError.message);
      return;
    }

    const { data: urlData } = supabase.storage.from("fittings").getPublicUrl(path);
    const publicUrl = `${urlData.publicUrl}?v=${Date.now()}`;

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        fittings_image_url: publicUrl,
        fittings_updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    setLoading(false);
    if (updateError) {
      setError(true);
      setMessage(updateError.message);
      return;
    }
    setPreview(publicUrl);
    setFile(null);
    setMessage("Fittings photo saved. You can try on any product now.");
  }

  if (!ready) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-muted-foreground">Loading…</main>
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
            Upload one fittings photo. Picko reuses it for every try-on — no per-product uploads.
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
                  {preview && !file ? "Replace fittings photo" : "Save fittings photo"}
                </>
              )}
            </Button>
          </form>

          <Button variant="ghost" size="sm" asChild className="px-0 text-muted-foreground">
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
