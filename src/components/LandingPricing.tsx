"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PricingModal } from "@/components/PricingModal";
import { ScrollReveal, Stagger, StaggerItem } from "@/components/ScrollReveal";
import { PICKO_PRO_PLANS, PRO_CHECKOUT_ENABLED } from "@/lib/pricing";

export function LandingPricing() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <section
        id="pricing"
        data-nav-tone="dark"
        className="scroll-mt-20 px-3 py-16 md:px-5 md:py-24"
      >
        <div className="mx-auto w-full max-w-7xl">
          <ScrollReveal>
            <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Pricing
            </p>
            <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
              Free to curate.{" "}
              <span className="font-accent italic font-normal">
                Pro when you want AI.
              </span>
            </h2>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
              Boards, links, and exports stay free. Upgrade for unlimited
              references, AI moodboards, motion clips, and presentations.
            </p>
          </ScrollReveal>

          <Stagger className="mt-12 grid gap-4 md:grid-cols-2 md:gap-5">
            <StaggerItem>
              <div className="h-full rounded-2xl border border-foreground/8 bg-[color-mix(in_srgb,var(--paper)_88%,white)] px-6 py-7 transition duration-300 hover:-translate-y-1 hover:border-foreground/15 md:px-8 md:py-8">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Free
                </p>
                <p className="font-display mt-3 text-3xl font-semibold tracking-tight">
                  ₦0
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Forever</p>
                <ul className="mt-6 space-y-2 text-sm leading-relaxed text-foreground/80">
                  <li>Unlimited classic moodboards</li>
                  <li>Up to 6 references per board</li>
                  <li>Edit, share, PNG export</li>
                </ul>
                <Link
                  href="/inspo"
                  className="group mt-8 inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-white/70 py-2 pr-2 pl-5 text-sm font-medium tracking-wide transition hover:border-foreground/30"
                >
                  Start free
                  <span className="flex size-8 items-center justify-center rounded-full bg-[var(--ink)] text-white transition duration-300 group-hover:rotate-12">
                    <ArrowUpRight className="size-3.5 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full rounded-2xl border border-foreground/8 bg-[color-mix(in_srgb,var(--paper)_88%,white)] px-6 py-7 transition duration-300 hover:-translate-y-1 hover:border-foreground/15 md:px-8 md:py-8">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-[var(--signal)] uppercase">
                  Picko Pro
                </p>
                <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
                  <div>
                    <p className="font-display text-3xl font-semibold tracking-tight">
                      {PICKO_PRO_PLANS.monthly.ngn}
                      <span className="text-base font-normal text-muted-foreground">
                        {PICKO_PRO_PLANS.monthly.period}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {PICKO_PRO_PLANS.monthly.usd}
                      {PICKO_PRO_PLANS.monthly.period}
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-semibold tracking-tight">
                      {PICKO_PRO_PLANS.yearly.ngn}
                      <span className="text-sm font-normal text-muted-foreground">
                        {PICKO_PRO_PLANS.yearly.period}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {PICKO_PRO_PLANS.yearly.usd}
                      {PICKO_PRO_PLANS.yearly.period} ·{" "}
                      {PICKO_PRO_PLANS.yearly.note}
                    </p>
                  </div>
                </div>
                <ul className="mt-6 space-y-2 text-sm leading-relaxed text-foreground/80">
                  <li>Everything in Free</li>
                  <li>Unlimited references & carousel slides</li>
                  <li>Generate with AI</li>
                  <li>Motion export</li>
                  <li>AI presentations</li>
                </ul>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="group mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--ink)] py-2 pr-2 pl-5 text-sm font-medium tracking-wide text-white transition hover:bg-[color-mix(in_srgb,var(--ink)_88%,white)]"
                >
                  {PRO_CHECKOUT_ENABLED ? "Upgrade to Pro" : "See Pro perks"}
                  <span className="flex size-8 items-center justify-center rounded-full bg-[var(--signal)] text-white transition duration-300 group-hover:scale-110 group-hover:rotate-12">
                    <ArrowUpRight className="size-3.5 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </button>
                {!PRO_CHECKOUT_ENABLED && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Checkout is paused for now.
                  </p>
                )}
              </div>
            </StaggerItem>
          </Stagger>
        </div>
      </section>

      <PricingModal open={open} onOpenChange={setOpen} />
    </>
  );
}
