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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
    <main className="mx-auto max-w-lg px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="font-[family-name:var(--font-display)] text-3xl">
            Upload product
          </CardTitle>
          <CardDescription>
            Images upload to secure storage and are validated (type/size, max
            8MB) before appearing in the shop.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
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
              />
            </div>
            {message && (
              <Alert variant="destructive">
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={loading}>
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
        </CardContent>
      </Card>
    </main>
  );
}
