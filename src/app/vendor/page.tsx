"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.href = "/login?next=/vendor";
      return;
    }
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("vendor_id", user.id)
      .order("created_at", { ascending: false });
    setProducts(data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      setMessage(error.message);
      return;
    }
    setProducts((p) => p.filter((x) => x.id !== id));
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">My products</h1>
          <p className="mt-2 text-muted-foreground">Manage what customers can try on.</p>
        </div>
        <Button asChild>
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image_url} alt="" className="size-16 rounded-md object-cover" />
            <div className="min-w-0 flex-1">
              <Link href={`/products/${p.id}`} className="font-medium hover:underline">
                {p.title}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="secondary">
                  {getProductType(p.product_type)?.label ?? p.product_type}
                </Badge>
                <span>{formatPrice(p.price_cents, p.currency)}</span>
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
