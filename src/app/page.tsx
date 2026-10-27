import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LandingPricing } from "@/components/LandingPricing";

const HERO_IMG =
  "https://images.unsplash.com/photo-1558171813-4c088753af8f?q=80&w=2400&auto=format&fit=crop";
const BOARD_A =
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=900&auto=format&fit=crop";
const BOARD_B =
  "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=900&auto=format&fit=crop";
const BOARD_C =
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=900&auto=format&fit=crop";

export default function HomePage() {
  return (
    <main className="relative overflow-x-hidden">
      {/* ── Hero: one composition, brand first ── */}
      <section className="relative flex min-h-[calc(100dvh-3.5rem)] flex-col overflow-hidden picko-grain">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMG}
            alt=""
            className="picko-ken h-full w-full object-cover object-center"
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
          <div className="picko-rise-delay-3 mt-10">
            <Link
              href="/inspo"
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-[var(--signal)] px-5 text-sm font-semibold tracking-wide text-white uppercase transition hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
            >
              Start a board
              <ArrowUpRight className="size-4" />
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

      {/* ── Visual: board energy ── */}
      <section className="relative overflow-hidden border-t border-foreground/10 bg-[var(--ink)] py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-white/45 uppercase">
            On the board
          </p>
          <h2 className="font-display mt-3 max-w-lg text-3xl font-semibold tracking-tight text-white md:text-4xl">
            Fashion is home base. Curation travels.
          </h2>
        </div>

        <div className="relative mx-auto mt-12 flex h-[min(52vh,28rem)] max-w-6xl items-center justify-center px-4 md:mt-16 md:px-6">
          {/* Collage plane — not cards-as-UI, atmospheric board mock */}
          <div
            className="picko-rise absolute left-[4%] top-[8%] w-[38%] max-w-xs rotate-[-4deg] overflow-hidden border border-white/15 bg-[#F7F6F2] p-[3%] shadow-[0_2px_0_rgba(0,0,0,0.25)] md:left-[10%]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BOARD_A}
              alt=""
              className="aspect-[4/5] w-full object-cover"
            />
            <p className="px-1 py-2 text-[0.65rem] tracking-[0.08em] text-[var(--ink)]/70">
              ref · coat
            </p>
          </div>
          <div
            className="picko-rise-delay-1 absolute right-[6%] top-[2%] w-[32%] max-w-[16rem] rotate-[3deg] overflow-hidden border border-white/10 bg-white/10 backdrop-blur-sm md:right-[14%]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BOARD_B}
              alt=""
              className="aspect-[5/4] w-full object-cover opacity-90"
            />
          </div>
          <div
            className="picko-rise-delay-2 absolute bottom-[6%] left-[28%] w-[36%] max-w-sm rotate-[-1.5deg] border border-white/15 bg-[color-mix(in_srgb,var(--signal)_18%,#1a1c22)] px-4 py-3 md:left-[34%]"
          >
            <p className="text-[0.6rem] font-semibold tracking-[0.14em] text-white/50 uppercase">
              Goals
            </p>
            <p className="mt-2 text-sm text-white/85">Outfit for Friday dinner</p>
            <p className="mt-1 text-sm text-white/45 line-through">
              Stay in this palette
            </p>
          </div>
          <div className="picko-rise-delay-3 absolute right-[18%] bottom-[18%] hidden size-16 rotate-[6deg] bg-[var(--signal)] sm:block md:size-20" />
          <div
            className="picko-fade absolute bottom-[10%] right-[8%] w-[22%] max-w-[9rem] rotate-[2deg] overflow-hidden border border-white/20 opacity-80 md:right-[10%]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BOARD_C}
              alt=""
              className="aspect-[3/4] w-full object-cover"
            />
          </div>
        </div>
      </section>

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
