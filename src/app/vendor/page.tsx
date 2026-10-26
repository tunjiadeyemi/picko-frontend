"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { api, getToken } from "@/lib/api";
import type { Product } from "@/lib/types";
import { getProductType } from "@/lib/product-types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export default function VendorDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    if (!getToken()) {
      window.location.href = "/login?next=/vendor";
      return;
    }
    try {
      const data = await api<Product[]>("/products/mine");
      setProducts(data);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to load");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id: string) {
    try {
      await api(`/products/${id}`, { method: "DELETE" });
      setProducts((p) => p.filter((x) => x.id !== id));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--signal)] uppercase">
            Vendor
          </p>
          <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            My products
          </h1>
          <p className="mt-2 text-muted-foreground">
            Manage what customers can try on.
          </p>
        </div>
        <Button
          asChild
          className="h-11 rounded-sm bg-[var(--signal)] font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
        >
          <Link href="/vendor/upload">
            <Plus />
            Upload product
          </Link>
        </Button>
      </div>
      {message && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      <Separator className="mt-8" />
      <ul className="divide-y">
        {products.length === 0 && (
          <li className="py-8 text-muted-foreground">No products yet.</li>
        )}
        {products.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-4 py-4">
            {p.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.imageUrl}
                alt=""
                className="size-16 rounded-md object-cover"
              />
            ) : (
              <div className="size-16 rounded-md bg-muted" />
            )}
            <div className="min-w-0 flex-1">
              <Link
                href={`/products/${p.id}`}
                className="font-medium hover:underline"
              >
                {p.title}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="secondary">
                  {getProductType(p.productType)?.label ?? p.productType}
                </Badge>
                {p.scanStatus !== "clean" && (
                  <Badge variant="outline">scan: {p.scanStatus}</Badge>
                )}
                <span>{formatPrice(p.priceCents, p.currency)}</span>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => remove(p.id)}
            >
              <Trash2 />
              Delete
            </Button>
          </li>
        ))}
      </ul>
    </main>
  );
}
