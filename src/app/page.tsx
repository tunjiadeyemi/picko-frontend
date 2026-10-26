import Link from "next/link";
import { Camera, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="relative flex min-h-[calc(100vh-4.5rem)] flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,#d8efe4_0%,transparent_50%),radial-gradient(ellipse_at_90%_20%,#f3e6d0_0%,transparent_45%),linear-gradient(180deg,var(--background),#e8efe9)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%231a2e24' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />

      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 md:py-24">
        <p className="font-[family-name:var(--font-display)] text-6xl leading-none tracking-tight md:text-8xl">
          Picko
        </p>
        <h1 className="mt-6 max-w-xl text-2xl font-medium leading-snug md:text-3xl">
          Style the piece. Then try it on.
        </h1>
        <p className="mt-4 max-w-md text-muted-foreground">
          Paste a product or social link for a moodboard — or shop and try
          garments on with your fittings photo.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link href="/inspo">
              <Sparkles />
              Style inspo
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="bg-background/60 backdrop-blur">
            <Link href="/products">
              <ShoppingBag />
              Browse shop
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="bg-background/60 backdrop-blur">
            <Link href="/settings">
              <Camera />
              Fittings photo
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
