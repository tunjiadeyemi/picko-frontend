"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PricingModal } from "@/components/PricingModal";
import { PICKO_PRO_PLANS } from "@/lib/pricing";

export function LandingPricing() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <section
        id="pricing"
        className="scroll-mt-20 border-t border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_88%,white)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Pricing
          </p>
          <h2 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
            Free to curate. Pro when you want AI.
          </h2>
          <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
            Boards, links, and exports stay free. Upgrade for AI moodboards,
            motion clips, and presentations.
          </p>

          <div className="mt-14 grid gap-10 border-t border-foreground/15 pt-10 md:grid-cols-2 md:gap-16">
            <div>
              <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Free
              </p>
              <p className="font-display mt-3 text-3xl font-semibold tracking-tight">
                ₦0
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Forever</p>
              <ul className="mt-6 space-y-2 text-sm leading-relaxed text-foreground/80">
                <li>Unlimited classic moodboards</li>
                <li>URL + upload references</li>
                <li>Edit, share, PNG export</li>
              </ul>
              <Link
                href="/inspo"
                className="mt-8 inline-flex h-11 items-center gap-2 rounded-sm border border-foreground/20 px-5 text-sm font-semibold tracking-wide uppercase transition hover:border-foreground/40"
              >
                Start free
                <ArrowUpRight className="size-4" />
              </Link>
            </div>

            <div>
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
                <li>Generate with AI</li>
                <li>Motion export</li>
                <li>AI presentations</li>
              </ul>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="mt-8 inline-flex h-11 items-center gap-2 rounded-sm bg-[var(--signal)] px-5 text-sm font-semibold tracking-wide text-white uppercase transition hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
              >
                Upgrade to Pro
                <ArrowUpRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <PricingModal open={open} onOpenChange={setOpen} />
    </>
  );
}
