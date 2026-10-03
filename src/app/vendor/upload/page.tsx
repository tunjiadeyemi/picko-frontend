"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = "/login?next=/vendor/upload";
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (profile?.role !== "vendor") {
        setMessage("Only vendor accounts can upload products. Sign up as a vendor.");
        return;
      }
      setAllowed(true);
    })();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || !productType) return;
    setLoading(true);
    setMessage(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const priceCents = Math.round(parseFloat(price) * 100);
    if (Number.isNaN(priceCents) || priceCents < 0) {
      setLoading(false);
      setMessage("Enter a valid price");
      return;
    }

    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, { contentType: file.type });

    if (uploadError) {
      setLoading(false);
      setMessage(uploadError.message);
      return;
    }

    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(path);

    const { data, error } = await supabase
      .from("products")
      .insert({
        vendor_id: user.id,
        title,
        price_cents: priceCents,
        currency: "USD",
        image_url: urlData.publicUrl,
        product_type: productType,
      })
      .select("id")
      .single();

    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    window.location.href = `/products/${data.id}`;
  }

  if (!allowed && !message) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-muted-foreground">Loading…</main>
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
            Add a photo, price, and product type so try-on prompting stays accurate.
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
            <ProductTypeSelect value={productType} onChange={setProductType} required />
            <div className="space-y-2">
              <Label htmlFor="image">Product image</Label>
              <Input
                id="image"
                required
                type="file"
                accept="image/*"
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
