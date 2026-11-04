"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { ScrollReveal } from "@/components/ScrollReveal";
import { LANDING_BOARD, unsplashPhoto } from "@/lib/landing-images";

const ease = [0.22, 1, 0.36, 1] as const;

const IMG = {
  a: LANDING_BOARD.a,
  b: LANDING_BOARD.b,
  c: LANDING_BOARD.c,
  d: {
    id: "photo-1483985988355-763728e1935b",
    src: unsplashPhoto("photo-1483985988355-763728e1935b", { w: 480, q: 70 }),
    width: 480,
    height: 600,
  },
} as const;

type Feature = {
  id: string;
  eyebrow: string;
  title: string;
  accent?: string;
  body: string;
  steps: string[];
  sample: "pin" | "fill" | "artist" | "share" | "mood" | "credits" | "motion";
};

/** Differentiating board moves — skip generic Canva-style drag/templates/undo. */
const FEATURES: Feature[] = [
  {
    id: "pin",
    eyebrow: "Live refs",
    title: "Pull from Instagram",
    accent: "and product pages.",
    body: "Paste a post or carousel — Picko resolves the images. Multi-select slides straight onto the board. Canva wants you to download and re-upload.",
    steps: [
      "Inspo → paste an Instagram or product URL.",
      "Tap the carousel slides you want (Pro = unlimited).",
      "Generate opens the editor with those pins.",
    ],
    sample: "pin",
  },
  {
    id: "fill",
    eyebrow: "Brief → board",
    title: "Fill vendor slots",
    accent: "from the pins.",
    body: "Drop a Wedding / Birthday kit, then pour real refs into Photo, Venue, Cake… Auto-fill walks empty frames. Templates that actually eat your research.",
    steps: [
      "Templates → Wedding (or Birthday / Party).",
      "Select an image + a dashed slot.",
      "Fill slot — or Auto-fill slots for the whole kit.",
    ],
    sample: "fill",
  },
  {
    id: "artist",
    eyebrow: "Sacred refs",
    title: "Lock the muse.",
    accent: "Mess up the copy.",
    body: "Mark a pin as a locked reference and spawn a working copy. Ghost an underlay to trace. Built for stylists who ruin the only good screenshot.",
    steps: [
      "Select a photo → Edit → Working copy.",
      "Original locks as Ref; edit the duplicate.",
      "Image → Underlay to trace at low opacity.",
    ],
    sample: "artist",
  },
  {
    id: "mood",
    eyebrow: "From the photo",
    title: "Mood sync",
    accent: "off the cover.",
    body: "Sample the cover (or selected) image into a live palette and restyle notes/cards — not a static brand kit you typed in by hand.",
    steps: [
      "Select the image that should lead.",
      "Style → Sync from image.",
      "Palette bricks + fonts update with the cover.",
    ],
    sample: "mood",
  },
  {
    id: "credits",
    eyebrow: "Attribution",
    title: "Credit the shoot",
    accent: "— then export it.",
    body: "Name and portfolio URL on each pin, then download a credits sheet for the deck or caption. Portfolio hygiene Canva doesn’t care about.",
    steps: [
      "Select an image → Image → Credit + URL.",
      "Repeat for the pins that matter.",
      "Share → Credits to download the .txt.",
    ],
    sample: "credits",
  },
  {
    id: "share",
    eyebrow: "Client mode",
    title: "Send a board,",
    accent: "not edit access.",
    body: "Client link is view-only with a feedback box — they can’t nuke your layers. Separate from the secret edit link you keep for the studio.",
    steps: [
      "Share → Client link (?view=client).",
      "They leave notes; tools stay locked.",
      "You see feedback when you reopen the board.",
    ],
    sample: "share",
  },
  {
    id: "motion",
    eyebrow: "Pro · Motion",
    title: "Board → story clip",
    accent: "in one pass.",
    body: "Ken Burns + title burn-in recorded from the live collage — a vertical WebM ready for Stories, not a timeline you have to animate by hand.",
    steps: [
      "Arrange the board until the look reads.",
      "Share → Generate motion (Pro).",
      "Download the story WebM and drop it in IG / WhatsApp.",
    ],
    sample: "motion",
  },
];

function SampleShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative aspect-[5/4] w-full overflow-hidden rounded-[1.25rem] border border-foreground/10 bg-[linear-gradient(160deg,#e9ebf0,#dfe3ea_45%,#e6e8ed)] shadow-[0_24px_60px_-36px_rgba(12,14,18,0.45)] md:rounded-[1.75rem] ${className}`}
    >
      {children}
    </div>
  );
}

function PinSample() {
  return (
    <SampleShell>
      <div className="absolute inset-4 grid grid-cols-3 gap-2 md:inset-6 md:gap-3">
        {[IMG.a, IMG.b, IMG.c].map((img, i) => (
          <div
            key={img.id}
            className={`relative overflow-hidden border-2 ${
              i < 2
                ? "border-[var(--signal)] ring-2 ring-[var(--signal)]/30"
                : "border-transparent opacity-55"
            }`}
          >
            <Image
              src={img.src}
              alt=""
              fill
              sizes="160px"
              quality={68}
              className="object-cover"
            />
            {i < 2 && (
              <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center bg-[var(--signal)] text-[0.65rem] font-bold text-white">
                {i + 1}
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="absolute bottom-3 left-3 rounded-[2px] bg-black/55 px-2 py-1 text-[0.65rem] font-semibold tracking-[0.12em] text-white uppercase">
        IG carousel · resolved
      </p>
    </SampleShell>
  );
}

function FillSample({ reduce }: { reduce: boolean | null }) {
  return (
    <SampleShell>
      <div className="absolute left-[8%] top-[12%] w-[34%] border border-dashed border-foreground/30">
        <span className="absolute left-1.5 top-1.5 z-10 bg-white/80 px-1 text-[0.55rem] font-semibold tracking-[0.12em] uppercase">
          Photo
        </span>
        <motion.div
          className="relative aspect-[4/5]"
          initial={false}
          animate={
            reduce
              ? undefined
              : { opacity: [0.35, 1, 1], scale: [0.92, 1, 1] }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease, times: [0, 0.35, 1] }}
        >
          <Image
            src={IMG.a.src}
            alt=""
            fill
            sizes="160px"
            quality={68}
            className="object-cover"
          />
        </motion.div>
      </div>
      <div className="absolute right-[10%] top-[22%] w-[28%] opacity-50">
        <div className="relative aspect-[4/5] overflow-hidden">
          <Image
            src={IMG.d.src}
            alt=""
            fill
            sizes="140px"
            quality={68}
            className="object-cover"
          />
        </div>
        <p className="mt-1 text-[0.6rem] text-muted-foreground">Ref · used</p>
      </div>
      <p className="absolute bottom-4 left-4 text-[0.65rem] font-semibold tracking-[0.12em] text-[var(--signal)] uppercase">
        Slot filled from pin
      </p>
    </SampleShell>
  );
}

function ArtistSample() {
  return (
    <SampleShell>
      <div className="absolute left-[8%] top-[12%] w-[36%] outline outline-1 outline-dashed outline-[var(--signal)]">
        <div className="relative aspect-[4/5] opacity-90">
          <Image
            src={IMG.a.src}
            alt=""
            fill
            sizes="160px"
            quality={68}
            className="object-cover"
          />
        </div>
        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 bg-white/90 px-1 py-0.5 text-[0.55rem] font-semibold tracking-[0.12em] uppercase">
          Ref
        </span>
      </div>
      <div className="absolute right-[10%] top-[18%] w-[38%]">
        <div
          className="relative aspect-[4/5] overflow-hidden"
          style={{ opacity: 0.4 }}
        >
          <Image
            src={IMG.a.src}
            alt=""
            fill
            sizes="160px"
            quality={68}
            className="object-cover"
          />
        </div>
        <p className="mt-1 text-[0.6rem] text-muted-foreground">
          Working · underlay
        </p>
      </div>
    </SampleShell>
  );
}

function MoodSample() {
  const swatches = ["#2F4F4F", "#C4A574", "#E8D5C4", "#FF3B1F", "#0C0E12"];
  return (
    <SampleShell>
      <div className="absolute left-[8%] top-[10%] w-[48%] overflow-hidden">
        <div className="relative aspect-[4/5]">
          <Image
            src={IMG.b.src}
            alt=""
            fill
            sizes="220px"
            quality={68}
            className="object-cover"
          />
        </div>
        <span className="absolute left-2 top-2 bg-black/50 px-1.5 py-0.5 text-[0.55rem] font-semibold tracking-[0.12em] text-white uppercase">
          Cover
        </span>
      </div>
      <div className="absolute right-[8%] top-[12%] flex w-10 flex-col gap-1.5">
        {swatches.map((c) => (
          <div
            key={c}
            className="aspect-square w-full border border-foreground/10"
            style={{ background: c }}
          />
        ))}
      </div>
      <div
        className="absolute bottom-[12%] left-[12%] w-[40%] p-3"
        style={{ background: "color-mix(in srgb, #C4A574 18%, white)" }}
      >
        <p className="font-accent text-lg italic text-foreground">Evening edit</p>
        <p className="mt-1 text-[0.7rem] text-foreground/65">Synced from cover</p>
      </div>
    </SampleShell>
  );
}

function CreditsSample() {
  return (
    <SampleShell>
      <div className="absolute left-[10%] top-[12%] w-[40%] overflow-hidden">
        <div className="relative aspect-[4/5]">
          <Image
            src={IMG.c.src}
            alt=""
            fill
            sizes="180px"
            quality={68}
            className="object-cover"
          />
        </div>
        <p className="absolute bottom-2 right-2 max-w-[80%] truncate bg-black/45 px-1.5 py-0.5 text-[0.55rem] text-white/90">
          Lena Okoye
        </p>
      </div>
      <div className="absolute right-[8%] top-[18%] w-[42%] border border-foreground/12 bg-white/85 p-3 font-mono text-[0.65rem] leading-relaxed text-foreground/80">
        <p className="font-semibold tracking-wide text-foreground">
          picko-credits.txt
        </p>
        <p className="mt-2">1. Lena Okoye — /l</p>
        <p>2. Studio North — /s</p>
        <p>3. ref · coat</p>
      </div>
    </SampleShell>
  );
}

function ShareSample() {
  const links = [
    { label: "View", hint: "Look only" },
    { label: "Edit", hint: "Studio key" },
    { label: "Client", hint: "Feedback only", active: true },
  ];
  return (
    <SampleShell>
      <div className="absolute inset-0 flex flex-col justify-center gap-3 px-6 md:px-10">
        {links.map((l) => (
          <div
            key={l.label}
            className={`flex items-center justify-between border px-3 py-2.5 ${
              l.active
                ? "border-[var(--signal)] bg-white/80"
                : "border-foreground/12 bg-white/50"
            }`}
          >
            <div>
              <p className="text-sm font-semibold tracking-tight">
                {l.label} link
              </p>
              <p className="text-[0.7rem] text-muted-foreground">{l.hint}</p>
            </div>
            {l.active && (
              <span className="text-[0.65rem] font-semibold tracking-[0.12em] text-[var(--signal)] uppercase">
                Feedback
              </span>
            )}
          </div>
        ))}
      </div>
    </SampleShell>
  );
}

function MotionSample({ reduce }: { reduce: boolean | null }) {
  return (
    <SampleShell className="bg-[linear-gradient(180deg,#1a1c22,#0c0e12)]">
      {/* Phone story frame */}
      <div className="absolute inset-y-4 left-1/2 w-[42%] max-w-[11rem] -translate-x-1/2 overflow-hidden rounded-[1.1rem] border border-white/15 bg-[#12141a] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)]">
        <motion.div
          className="absolute inset-0"
          animate={
            reduce
              ? undefined
              : { scale: [1.05, 1.18, 1.05], x: ["0%", "-3%", "0%"] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease }}
        >
          <Image
            src={IMG.a.src}
            alt=""
            fill
            sizes="180px"
            quality={68}
            className="object-cover opacity-90"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
        <motion.p
          className="absolute bottom-8 left-3 right-3 font-display text-sm font-semibold tracking-tight text-white"
          animate={reduce ? undefined : { opacity: [0, 1, 1, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, times: [0, 0.2, 0.75, 1] }}
        >
          Soft tailoring
        </motion.p>
        <p className="absolute bottom-3 left-3 text-[0.55rem] font-semibold tracking-[0.14em] text-white/55 uppercase">
          Story · WebM
        </p>
      </div>
      <span className="absolute right-4 top-4 bg-[var(--signal)] px-2 py-0.5 text-[0.55rem] font-semibold tracking-[0.14em] text-white uppercase">
        Pro
      </span>
    </SampleShell>
  );
}

function FeatureSample({
  kind,
  reduce,
}: {
  kind: Feature["sample"];
  reduce: boolean | null;
}) {
  switch (kind) {
    case "pin":
      return <PinSample />;
    case "fill":
      return <FillSample reduce={reduce} />;
    case "artist":
      return <ArtistSample />;
    case "mood":
      return <MoodSample />;
    case "credits":
      return <CreditsSample />;
    case "share":
      return <ShareSample />;
    case "motion":
      return <MotionSample reduce={reduce} />;
  }
}

export function LandingFeatures() {
  const reduce = useReducedMotion();

  return (
    <div className="relative">
      <section
        data-nav-tone="dark"
        className="px-3 pt-8 pb-4 md:px-5 md:pt-12 md:pb-6"
      >
        <div className="mx-auto w-full max-w-7xl">
          <ScrollReveal>
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Only on Picko
            </p>
            <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
              The moves Canva{" "}
              <span className="font-accent italic font-normal">
                doesn’t ship.
              </span>
            </h2>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
              Link-native refs, sacred locks, slot fill, client feedback —
              fashion-brief tooling, not another generic canvas.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {FEATURES.map((feature, index) => {
        const flip = index % 2 === 1;
        return (
          <section
            key={feature.id}
            id={`feature-${feature.id}`}
            data-nav-tone="dark"
            className="scroll-mt-20 px-3 py-12 md:px-5 md:py-16"
          >
            <div className="mx-auto grid w-full max-w-7xl items-center gap-8 md:grid-cols-12 md:gap-12">
              <ScrollReveal
                className={`md:col-span-6 ${flip ? "md:order-2" : ""}`}
                delay={0.05}
              >
                <FeatureSample kind={feature.sample} reduce={reduce} />
              </ScrollReveal>

              <ScrollReveal
                className={`md:col-span-5 ${flip ? "md:order-1 md:col-start-1" : "md:col-start-8"}`}
                delay={0.12}
              >
                <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-[var(--signal)] uppercase">
                  {feature.eyebrow}
                </p>
                <h3 className="font-display mt-3 text-2xl font-semibold tracking-tight md:text-3xl">
                  {feature.title}
                  {feature.accent ? (
                    <>
                      {" "}
                      <span className="font-accent italic font-normal">
                        {feature.accent}
                      </span>
                    </>
                  ) : null}
                </h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-foreground/75">
                  {feature.body}
                </p>

                <div className="mt-6 border-t border-foreground/10 pt-5">
                  <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    How to
                  </p>
                  <ol className="mt-3 space-y-2.5">
                    {feature.steps.map((step, i) => (
                      <li
                        key={step}
                        className="flex gap-3 text-sm leading-relaxed text-foreground/85"
                      >
                        <span className="font-display w-5 shrink-0 text-base font-semibold text-foreground/35 tabular-nums">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {index === FEATURES.length - 1 && (
                  <Link
                    href="/inspo"
                    className="group mt-8 inline-flex items-center gap-2 text-sm font-medium tracking-wide text-foreground"
                  >
                    Try it on a board
                    <ArrowUpRight className="size-4 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                )}
              </ScrollReveal>
            </div>
          </section>
        );
      })}
    </div>
  );
}
