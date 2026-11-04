"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { LandingBoardDemo } from "@/components/LandingBoardDemo";
import { LandingFeatures } from "@/components/LandingFeatures";
import { LandingPricing } from "@/components/LandingPricing";
import { ScrollReveal, Stagger, StaggerItem } from "@/components/ScrollReveal";
import { LANDING_HERO } from "@/lib/landing-images";

const ease = [0.22, 1, 0.36, 1] as const;

const INDUSTRIES = [
  ["Wardrobe", "Looks, layers, and what to wear next."],
  ["Spaces", "Materials, furniture, and mood for a room."],
  ["Sets & film", "Refs, props, and continuity boards."],
  ["Assortments", "SKUs, colorways, and buyer edits."],
] as const;

export function LandingHome() {
  const reduce = useReducedMotion();

  return (
    <main className="relative overflow-x-hidden bg-[color-mix(in_srgb,var(--mist)_70%,white)]">
      {/* Hero — only this block flips nav to white; everywhere else stays black */}
      <section
        data-nav-tone="light"
        className="px-3 pt-3 pb-4 md:px-5 md:pt-4 md:pb-6"
      >
        <div className="relative flex min-h-[calc(100dvh-4.75rem)] w-full flex-col overflow-hidden rounded-[1.75rem] bg-[color-mix(in_srgb,var(--mist)_55%,#c8ced8)] md:rounded-[2.5rem]">
          <motion.div
            className="absolute inset-0 will-change-[clip-path]"
            initial={reduce ? false : { clipPath: "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)" }}
            animate={{
              // Slanted leading edge through the wipe (sleeve peel)
              clipPath: [
                "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)",
                "polygon(0% 0%, 32% 0%, 14% 100%, 0% 100%)",
                "polygon(0% 0%, 68% 0%, 52% 100%, 0% 100%)",
                "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
              ],
            }}
            transition={
              reduce
                ? { duration: 0 }
                : {
                    duration: 1.4,
                    times: [0, 0.32, 0.68, 1],
                    ease: [0.65, 0.05, 0.2, 1],
                  }
            }
          >
            <motion.div
              className="absolute inset-0"
              initial={reduce ? false : { scale: 1.06 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.6, ease, delay: 0.05 }}
            >
              <Image
                src={LANDING_HERO.src}
                alt=""
                fill
                priority
                sizes="(max-width: 640px) 100vw, (max-width: 1200px) 100vw, 1600px"
                quality={72}
                className="picko-ken object-cover object-[center_30%]"
              />
            </motion.div>
            <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--ink)_48%,transparent)]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--ink)_55%,transparent)] via-transparent to-[color-mix(in_srgb,var(--ink)_28%,transparent)]" />
          </motion.div>

          {/* Soft wipe highlight along the reveal edge */}
          {!reduce && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 z-[1] w-[28%] bg-gradient-to-r from-transparent via-white/25 to-transparent mix-blend-overlay"
              initial={{ left: "-20%", opacity: 0 }}
              animate={{ left: "100%", opacity: [0, 0.85, 0.85, 0] }}
              transition={{
                duration: 1.35,
                ease: [0.65, 0.05, 0.2, 1],
                times: [0, 0.15, 0.75, 1],
              }}
            />
          )}

          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-16 text-center md:px-10 md:py-20">
            <motion.p
              className="font-display text-[clamp(3.25rem,12vw,7.5rem)] leading-[0.88] font-semibold tracking-[-0.04em] text-white"
              initial={reduce ? false : { opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease, delay: 0.55 }}
            >
              Picko
            </motion.p>
            <motion.h1
              className="mt-6 text-[clamp(1.35rem,3.6vw,2.35rem)] leading-[1.2] font-medium text-white/95"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease, delay: 0.68 }}
            >
              Pin the look.{" "}
              <motion.span
                className="font-accent inline-block italic text-[clamp(1.55rem,4vw,2.75rem)] text-white"
                initial={reduce ? false : { opacity: 0, filter: "blur(8px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.85, ease, delay: 0.82 }}
              >
                Make the pick.
              </motion.span>
            </motion.h1>
            <motion.p
              className="mt-4 text-[0.95rem] leading-relaxed text-white/70"
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease, delay: 0.88 }}
            >
              Moodboards for outfits first — open enough for sets, spaces, and
              briefs.
            </motion.p>
            <motion.div
              className="mt-9"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease, delay: 0.98 }}
            >
              <Link
                href="/inspo"
                className="group inline-flex items-center gap-3 rounded-full border border-white/45 bg-white/5 py-1.5 pr-1.5 pl-5 text-sm font-medium tracking-wide text-white backdrop-blur-sm transition hover:border-white/70 hover:bg-white/10"
              >
                Start a board
                <span className="flex size-9 items-center justify-center rounded-full bg-[var(--ink)] text-white transition duration-300 group-hover:bg-[var(--signal)] group-hover:rotate-12">
                  <ArrowUpRight className="size-4 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* What it is · light surface → dark nav text */}
      <section
        data-nav-tone="dark"
        className="px-3 py-16 md:px-5 md:py-24"
      >
        <div className="mx-auto grid w-full max-w-7xl gap-8 md:grid-cols-12 md:gap-14">
          <ScrollReveal className="md:col-span-5">
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Curate
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
              A board is where the decision happens.
            </h2>
          </ScrollReveal>
          <ScrollReveal className="md:col-span-7 md:pt-10" delay={0.1}>
            <p className="max-w-xl text-lg leading-relaxed text-foreground/75">
              Drop in Instagram, product links, or photos. Arrange them like a
              scrapbook — polaroids, notes, to-dos, goals, swatches. Share a
              link when the look is ready.
            </p>
          </ScrollReveal>
        </div>
      </section>

      <div id="board-demo" className="scroll-mt-16">
        <LandingBoardDemo />
      </div>

      <div id="features" className="scroll-mt-16">
        <LandingFeatures />
      </div>

      {/* Across industries */}
      <section
        data-nav-tone="dark"
        className="px-3 py-16 md:px-5 md:py-24"
      >
        <div className="mx-auto w-full max-w-7xl">
          <ScrollReveal>
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Beyond the closet
            </p>
            <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
              Same tools.{" "}
              <span className="font-accent italic font-normal">
                Different brief.
              </span>
            </h2>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
              When picking is visual — wardrobe, set design, interiors, campaign
              refs — Picko is where you pin, edit, and decide.
            </p>
          </ScrollReveal>

          <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map(([title, body]) => (
              <StaggerItem key={title}>
                <div className="h-full rounded-2xl border border-foreground/8 bg-[color-mix(in_srgb,var(--paper)_85%,white)] px-5 py-5 transition duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-[0_18px_40px_-28px_rgba(12,14,18,0.35)]">
                  <p className="font-display text-lg font-semibold tracking-tight">
                    {title}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {body}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <LandingPricing />

      {/* Close */}
      <section className="px-3 pb-6 md:px-5 md:pb-8">
        <ScrollReveal kind="scaleIn">
          <div
            data-nav-tone="light"
            className="relative flex w-full flex-col items-start gap-8 overflow-hidden rounded-[1.75rem] bg-[var(--ink)] px-6 py-16 md:flex-row md:items-end md:justify-between md:rounded-[2.5rem] md:px-12 md:py-20"
          >
            <div>
              <p className="font-display text-4xl font-semibold tracking-tight text-white md:text-5xl">
                Open a board.
              </p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
                Start from a link or a photo. Shape it until the pick is
                obvious.
              </p>
            </div>
            <Link
              href="/inspo"
              className="group inline-flex items-center gap-3 rounded-full bg-white py-1.5 pr-1.5 pl-5 text-sm font-medium tracking-wide text-[var(--ink)] transition hover:bg-white/90"
            >
              Go to inspo
              <span className="flex size-9 items-center justify-center rounded-full bg-[var(--signal)] text-white transition duration-300 group-hover:scale-110 group-hover:rotate-12">
                <ArrowUpRight className="size-4 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </div>
        </ScrollReveal>
      </section>
    </main>
  );
}
