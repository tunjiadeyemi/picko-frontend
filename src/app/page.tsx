import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function HomePage() {
  return (
    <main className="relative flex min-h-[calc(100vh-3.75rem)] flex-col overflow-hidden picko-grain">
      {/* Full-bleed atmosphere — fashion floor as the visual plane */}
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=2400&auto=format&fit=crop"
          alt=""
          className="picko-ken h-full w-full object-cover object-[center_20%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30" />
      </div>

      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-4 pb-16 pt-24 md:justify-center md:px-6 md:pb-24 md:pt-16">
        <p className="picko-rise font-display text-[clamp(4.5rem,18vw,11rem)] leading-[0.85] font-semibold tracking-[-0.04em] text-white">
          Picko
        </p>
        <h1 className="picko-rise-delay-1 mt-6 max-w-lg text-xl font-medium leading-snug text-white/95 md:text-2xl">
          See the fit before you commit.
        </h1>
        <p className="picko-rise-delay-2 mt-3 max-w-md text-[0.95rem] leading-relaxed text-white/70">
          One fittings photo. Real garments. Virtual try-on that feels like a
          private fitting room.
        </p>
        <div className="picko-rise-delay-3 mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/products"
            className="inline-flex h-11 items-center gap-2 rounded-sm bg-[var(--signal)] px-5 text-sm font-semibold tracking-wide text-white uppercase transition hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
          >
            Enter shop
            <ArrowUpRight className="size-4" />
          </Link>
          <Link
            href="/inspo"
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/35 bg-white/5 px-5 text-sm font-medium tracking-wide text-white uppercase backdrop-blur-sm transition hover:border-white/60 hover:bg-white/10"
          >
            Style inspo
          </Link>
        </div>
      </section>
    </main>
  );
}
