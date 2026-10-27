import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { LandingBoardDemo } from "@/components/LandingBoardDemo";
import { LandingPricing } from "@/components/LandingPricing";
import { LANDING_HERO } from "@/lib/landing-images";

export default function HomePage() {
  return (
    <main className="relative overflow-x-hidden">
      {/* ── Hero: one composition, brand first ── */}
      <section className="relative flex min-h-[calc(100dvh-3.5rem)] flex-col overflow-hidden picko-grain">
        <div className="absolute inset-0">
          <Image
            src={LANDING_HERO.src}
            alt=""
            fill
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1400px"
            quality={68}
            className="picko-ken object-cover object-center"
          />
          <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--ink)_72%,transparent)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)] via-transparent to-[color-mix(in_srgb,var(--ink)_45%,transparent)]" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-4 pb-16 pt-20 md:justify-center md:px-6 md:pb-24">
          <p className="picko-rise font-display text-[clamp(4.25rem,16vw,10.5rem)] leading-[0.82] font-semibold tracking-[-0.045em] text-white">
            Picko
          </p>
          <h1 className="picko-rise-delay-1 mt-5 max-w-xl text-xl font-medium leading-snug text-white/95 md:text-2xl">
            Moodboards that help you pick — outfits first, anything you curate.
          </h1>
          <p className="picko-rise-delay-2 mt-3 max-w-md text-[0.95rem] leading-relaxed text-white/65">
            Pin references, shape the board, track goals. Built for getting
            dressed — open enough for sets, spaces, and briefs.
          </p>
          <div className="picko-rise-delay-3 mt-10 flex flex-wrap gap-3">
            <Link
              href="/inspo"
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-[var(--signal)] px-5 text-sm font-semibold tracking-wide text-white uppercase transition hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
            >
              Start a board
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href="/#board-demo"
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/25 px-5 text-sm font-semibold tracking-wide text-white/90 uppercase transition hover:border-white/50"
            >
              Try the demo
            </Link>
          </div>
        </div>
      </section>

      {/* ── What it is ── */}
      <section className="border-t border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_88%,white)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-12 md:gap-12 md:px-6 md:py-28">
          <div className="md:col-span-5">
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Curate
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              A board is where the decision happens.
            </h2>
          </div>
          <div className="md:col-span-7 md:pt-8">
            <p className="max-w-xl text-lg leading-relaxed text-foreground/80">
              Drop in Instagram, product links, or photos. Arrange them like a
              scrapbook — polaroids, notes, to-dos, goals, swatches. Share a
              link when the look (or the brief) is ready.
            </p>
          </div>
        </div>
      </section>

      <div id="board-demo" className="scroll-mt-16">
        <LandingBoardDemo />
      </div>

      {/* ── Across industries ── */}
      <section className="border-t border-foreground/10">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Beyond the closet
          </p>
          <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
            Same tools. Different brief.
          </h2>
          <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
            When picking is visual — wardrobe, set design, interiors, campaign
            refs, product assortments — Picko is the place you pin, edit, and
            decide together.
          </p>

          <ul className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["Wardrobe", "Looks, layers, and what to wear next."],
                ["Spaces", "Materials, furniture, and mood for a room."],
                ["Sets & film", "Refs, props, and continuity boards."],
                ["Assortments", "SKUs, colorways, and buyer edits."],
              ] as const
            ).map(([title, body]) => (
              <li key={title} className="border-t border-foreground/15 pt-4">
                <p className="font-display text-lg font-semibold tracking-tight">
                  {title}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <LandingPricing />

      {/* ── Close ── */}
      <section className="border-t border-foreground/10 bg-[var(--ink)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-20 md:flex-row md:items-end md:justify-between md:px-6 md:py-24">
          <div>
            <p className="font-display text-4xl font-semibold tracking-tight text-white md:text-5xl">
              Open a board.
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
              Start from a link or a photo. Shape it until the pick is obvious.
            </p>
          </div>
          <Link
            href="/inspo"
            className="inline-flex h-11 items-center gap-2 rounded-sm bg-[var(--signal)] px-5 text-sm font-semibold tracking-wide text-white uppercase transition hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
          >
            Go to inspo
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
