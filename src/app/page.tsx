import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { LandingBoardDemo } from "@/components/LandingBoardDemo";
import { LandingPricing } from "@/components/LandingPricing";
import { LANDING_HERO } from "@/lib/landing-images";

export default function HomePage() {
  return (
    <main className="relative overflow-x-hidden bg-[color-mix(in_srgb,var(--mist)_70%,white)]">
      {/* Hero — one composition: brand, line, CTA, dominant image */}
      <section className="px-3 pt-3 pb-4 md:px-5 md:pt-4 md:pb-6">
        <div className="relative flex min-h-[calc(100dvh-4.75rem)] w-full flex-col overflow-hidden rounded-[1.75rem] md:rounded-[2.5rem]">
          <div className="absolute inset-0">
            <Image
              src={LANDING_HERO.src}
              alt=""
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1200px) 100vw, 1480px"
              quality={72}
              className="picko-ken object-cover object-[center_30%]"
            />
            <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--ink)_48%,transparent)]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--ink)_55%,transparent)] via-transparent to-[color-mix(in_srgb,var(--ink)_28%,transparent)]" />
          </div>

          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-16 text-center md:px-10 md:py-20">
            <p className="picko-rise font-display text-[clamp(3.25rem,12vw,7.5rem)] leading-[0.88] font-semibold tracking-[-0.04em] text-white">
              Picko
            </p>
            <h1 className="picko-rise-delay-1 mt-6 text-[clamp(1.35rem,3.6vw,2.35rem)] leading-[1.2] font-medium text-white/95">
              Pin the look.{" "}
              <span className="font-accent italic text-[clamp(1.55rem,4vw,2.75rem)] text-white">
                Make the pick.
              </span>
            </h1>
            <p className="picko-rise-delay-2 mt-4 text-[0.95rem] leading-relaxed text-white/70">
              Moodboards for outfits first — open enough for sets, spaces, and
              briefs.
            </p>
            <div className="picko-rise-delay-3 mt-9">
              <Link
                href="/inspo"
                className="group inline-flex items-center gap-3 rounded-full border border-white/45 bg-white/5 py-1.5 pr-1.5 pl-5 text-sm font-medium tracking-wide text-white backdrop-blur-sm transition hover:border-white/70 hover:bg-white/10"
              >
                Start a board
                <span className="flex size-9 items-center justify-center rounded-full bg-[var(--ink)] text-white transition group-hover:bg-[var(--signal)]">
                  <ArrowUpRight className="size-4" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What it is */}
      <section className="px-3 py-16 md:px-5 md:py-24">
        <div className="mx-auto grid w-full max-w-7xl gap-8 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-5">
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Curate
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              A board is where the decision happens.
            </h2>
          </div>
          <div className="md:col-span-7 md:pt-10">
            <p className="max-w-xl text-lg leading-relaxed text-foreground/75">
              Drop in Instagram, product links, or photos. Arrange them like a
              scrapbook — polaroids, notes, to-dos, goals, swatches. Share a
              link when the look is ready.
            </p>
          </div>
        </div>
      </section>

      <div id="board-demo" className="scroll-mt-16">
        <LandingBoardDemo />
      </div>

      {/* Across industries */}
      <section className="px-3 py-16 md:px-5 md:py-24">
        <div className="mx-auto w-full max-w-7xl">
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Beyond the closet
          </p>
          <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
            Same tools.{" "}
            <span className="font-accent italic font-normal">Different brief.</span>
          </h2>
          <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
            When picking is visual — wardrobe, set design, interiors, campaign
            refs — Picko is where you pin, edit, and decide.
          </p>

          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["Wardrobe", "Looks, layers, and what to wear next."],
                ["Spaces", "Materials, furniture, and mood for a room."],
                ["Sets & film", "Refs, props, and continuity boards."],
                ["Assortments", "SKUs, colorways, and buyer edits."],
              ] as const
            ).map(([title, body]) => (
              <li
                key={title}
                className="rounded-2xl border border-foreground/8 bg-[color-mix(in_srgb,var(--paper)_85%,white)] px-5 py-5"
              >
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

      {/* Close */}
      <section className="px-3 pb-6 md:px-5 md:pb-8">
        <div className="relative flex w-full flex-col items-start gap-8 overflow-hidden rounded-[1.75rem] bg-[var(--ink)] px-6 py-16 md:flex-row md:items-end md:justify-between md:rounded-[2.5rem] md:px-12 md:py-20">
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
            className="group inline-flex items-center gap-3 rounded-full bg-white py-1.5 pr-1.5 pl-5 text-sm font-medium tracking-wide text-[var(--ink)] transition hover:bg-white/90"
          >
            Go to inspo
            <span className="flex size-9 items-center justify-center rounded-full bg-[var(--signal)] text-white">
              <ArrowUpRight className="size-4" />
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}
