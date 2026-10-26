import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { apiServer } from "@/lib/api";
import { getProductType, supportsTryOn } from "@/lib/product-types";
import type { Product } from "@/lib/types";
import { TryOnButton } from "@/components/TryOnButton";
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
  let product: Product;
  try {
    product = await apiServer<Product>(`/products/${id}`);
  } catch {
    notFound();
  }

  const typeLabel =
    getProductType(product.productType)?.label ?? product.productType;
  const canTryOn = supportsTryOn(product.productType);

  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-2 lg:gap-16">
      <div className="picko-fade overflow-hidden bg-muted">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.title}
            className="aspect-[3/4] w-full object-cover"
          />
        ) : (
          <div className="flex aspect-[3/4] items-center justify-center text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="picko-rise flex flex-col justify-center">
        <p className="text-[0.7rem] font-semibold tracking-[0.2em] text-[var(--signal)] uppercase">
          {typeLabel}
        </p>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight md:text-5xl lg:text-6xl">
          {product.title}
        </h1>
        <p className="mt-5 text-xl font-medium tabular-nums">
          {formatPrice(product.priceCents, product.currency)}
        </p>
        {canTryOn ? (
          <p className="mt-6 max-w-md text-muted-foreground leading-relaxed">
            Try it on using the fittings photo saved in your settings. No selfie
            upload on this page.
          </p>
        ) : (
          <p className="mt-6 max-w-md text-muted-foreground leading-relaxed">
            Virtual try-on is only available for clothing (tops, bottoms,
            dresses) — not bags, shoes, or accessories.
          </p>
        )}
        <div className="mt-10 flex flex-wrap gap-3">
          {canTryOn && <TryOnButton productId={product.id} />}
          <Button
            variant="outline"
            size="lg"
            asChild
            className="h-11 rounded-sm border-foreground/20 bg-transparent"
          >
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
