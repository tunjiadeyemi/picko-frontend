import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProductType } from "@/lib/product-types";
import { TryOnButton } from "@/components/TryOnButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (!product) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let hasFittings = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("fittings_image_url")
      .eq("id", user.id)
      .maybeSingle();
    hasFittings = !!profile?.fittings_image_url;
  }

  const typeLabel = getProductType(product.product_type)?.label ?? product.product_type;

  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-2">
      <div className="overflow-hidden rounded-xl bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.title}
          className="aspect-[3/4] w-full object-cover"
        />
      </div>
      <div className="flex flex-col justify-center">
        <Badge variant="secondary" className="w-fit uppercase tracking-wide">
          {typeLabel}
        </Badge>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-5xl">
          {product.title}
        </h1>
        <p className="mt-4 text-xl">{formatPrice(product.price_cents, product.currency)}</p>
        <p className="mt-6 max-w-md text-muted-foreground">
          Try it on using the fittings photo saved in your settings. No selfie upload on this page.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <TryOnButton
            productId={product.id}
            signedIn={!!user}
            hasFittings={hasFittings}
          />
          <Button variant="outline" size="lg" asChild>
            <Link href="/products">
              <ArrowLeft />
              Back to shop
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
