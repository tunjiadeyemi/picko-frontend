import Link from "next/link";
import { apiServer } from "@/lib/api";
import { getProductType } from "@/lib/product-types";
import type { Product } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export default async function ProductsPage() {
  const configured = !!process.env.NEXT_PUBLIC_API_URL;
  let products: Product[] = [];
  let loadError: string | null = null;

  if (configured) {
    try {
      products = await apiServer<Product[]>("/products");
    } catch {
      loadError = "Could not reach the API. Is the Nest server running?";
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <header className="picko-rise max-w-2xl">
        <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--signal)] uppercase">
          Collection
        </p>
        <h1 className="font-display mt-3 text-5xl font-semibold tracking-tight md:text-6xl">
          Shop
        </h1>
        <p className="mt-4 max-w-md text-muted-foreground">
          Pick a piece, then try it on with the fittings photo saved in your
          settings.
        </p>
      </header>

      {!configured && (
        <Alert className="mt-10">
          <AlertDescription>
            Add <code>NEXT_PUBLIC_API_URL</code> to <code>.env.local</code>{" "}
            (e.g. http://localhost:3000).
          </AlertDescription>
        </Alert>
      )}

      {loadError && (
        <Alert variant="destructive" className="mt-10">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      )}

      <div className="picko-rise-delay-1 mt-14 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p, i) => (
          <Link
            key={p.id}
            href={`/products/${p.id}`}
            className="group block"
            style={{ animationDelay: `${0.05 * (i % 6)}s` }}
          >
            <div className="relative overflow-hidden bg-muted">
              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.imageUrl}
                  alt={p.title}
                  className="aspect-[3/4] w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div className="flex aspect-[3/4] items-center justify-center text-sm text-muted-foreground">
                  No image
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition group-hover:opacity-100" />
            </div>
            <div className="mt-4 flex items-start justify-between gap-3 border-t border-foreground/10 pt-3">
              <div>
                <h2 className="font-medium leading-snug tracking-tight">
                  {p.title}
                </h2>
                <p className="mt-1 text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase">
                  {getProductType(p.productType)?.label ?? p.productType}
                </p>
              </div>
              <p className="shrink-0 text-sm font-medium tabular-nums">
                {formatPrice(p.priceCents, p.currency)}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {configured && !loadError && products.length === 0 && (
        <p className="mt-14 text-muted-foreground">
          No products yet.{" "}
          <Link
            href="/vendor/upload"
            className="picko-underline font-medium text-foreground"
          >
            Vendors can upload
          </Link>
          .
        </p>
      )}
    </main>
  );
}
