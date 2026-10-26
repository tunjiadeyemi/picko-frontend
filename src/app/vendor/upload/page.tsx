"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Upload } from "lucide-react";
import { api, getToken, uploadToPresignedUrl } from "@/lib/api";
import type { Product, Profile } from "@/lib/types";
import { ProductTypeSelect } from "@/components/ProductTypeSelect";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
const MAX_BYTES = 8_000_000;

export default function VendorUploadPage() {
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [productType, setProductType] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    (async () => {
      if (!getToken()) {
        window.location.href = "/login?next=/vendor/upload";
        return;
      }
      try {
        const me = await api<Profile>("/auth/me");
        if (me.role !== "vendor") {
          setMessage(
            "Only vendor accounts can upload products. Sign up as a vendor.",
          );
          return;
        }
        setAllowed(true);
      } catch {
        window.location.href = "/login?next=/vendor/upload";
      }
    })();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || !productType) return;
    setLoading(true);
    setMessage(null);

    if (file.size > MAX_BYTES) {
      setLoading(false);
      setMessage("Image must be 8MB or smaller");
      return;
    }

    const priceCents = Math.round(parseFloat(price) * 100);
    if (Number.isNaN(priceCents) || priceCents < 0) {
      setLoading(false);
      setMessage("Enter a valid price");
      return;
    }

    try {
      const contentType = file.type || "image/jpeg";
      const contentLength = file.size;
      const { key, uploadUrl } = await api<{ key: string; uploadUrl: string }>(
        "/storage/presign-upload",
        {
          method: "POST",
          body: { kind: "products", contentType, contentLength },
        },
      );
      await uploadToPresignedUrl(uploadUrl, file);
      await api("/storage/uploads/complete", {
        method: "POST",
        body: { kind: "products", key, contentType, contentLength },
      });
      const product = await api<Product>("/products", {
        method: "POST",
        body: {
          title,
          priceCents,
          currency: "USD",
          imageObjectKey: key,
          productType,
        },
      });
      window.location.href = `/products/${product.id}`;
    } catch (err) {
      setLoading(false);
      setMessage(err instanceof Error ? err.message : "Upload failed");
    }
  }

  if (!allowed && !message) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-muted-foreground">
        Loading…
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
        <Button variant="link" className="mt-4 px-0" asChild>
          <Link href="/login">Sign up as vendor</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-12 md:py-16">
      <header className="picko-rise">
        <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--signal)] uppercase">
          Vendor
        </p>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight">
          Upload product
        </h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          Images upload to secure storage and are validated (type/size, max
          8MB) before appearing in the shop.
        </p>
      </header>
      <form
        onSubmit={onSubmit}
        className="picko-rise-delay-1 mt-10 space-y-5 border-t border-foreground/10 pt-8"
      >
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-11 rounded-sm bg-card/70"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Price (USD)</Label>
          <Input
            id="price"
            required
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="h-11 rounded-sm bg-card/70"
          />
        </div>
        <ProductTypeSelect
          value={productType}
          onChange={setProductType}
          required
        />
        <div className="space-y-2">
          <Label htmlFor="image">Product image</Label>
          <Input
            id="image"
            required
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="rounded-sm bg-card/70"
          />
        </div>
        {message && (
          <Alert variant="destructive">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          disabled={loading}
          className="h-11 rounded-sm bg-[var(--signal)] font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <Upload />
              Publish product
            </>
          )}
        </Button>
      </form>
    </main>
  );
}
