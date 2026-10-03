import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProductType } from "@/lib/product-types";
import type { Product } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export default async function ProductsPage() {
  const configured =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let products: Product[] = [];
  if (configured) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    products = data ?? [];
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Shop</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">
        Pick a piece, then try it on with the fittings photo saved in your settings.
      </p>

      {!configured && (
        <Alert className="mt-8">
          <AlertDescription>
            Add Supabase keys to <code>.env.local</code> to load products.
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <Link key={p.id} href={`/products/${p.id}`} className="group block">
            <div className="overflow-hidden rounded-lg bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image_url}
                alt={p.title}
                className="aspect-[3/4] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-3">
              <div>
                <h2 className="font-medium">{p.title}</h2>
                <Badge variant="secondary" className="mt-1">
                  {getProductType(p.product_type)?.label ?? p.product_type}
                </Badge>
              </div>
              <p className="text-sm">{formatPrice(p.price_cents, p.currency)}</p>
            </div>
          </Link>
        ))}
      </div>

      {configured && products.length === 0 && (
        <p className="mt-10 text-muted-foreground">
          No products yet.{" "}
          <Button variant="link" className="h-auto px-0" asChild>
            <Link href="/vendor/upload">Vendors can upload</Link>
          </Button>
          .
        </p>
      )}
    </main>
  );
}
