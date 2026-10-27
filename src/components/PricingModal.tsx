"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PLANS = {
  monthly: {
    label: "Monthly",
    ngn: "₦5,000",
    usd: "$3.70",
    period: "/ month",
    note: "Billed monthly",
  },
  yearly: {
    label: "Yearly",
    ngn: "₦50,000",
    usd: "$37.00",
    period: "/ year",
    note: "2 months free vs monthly",
  },
} as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureLabel?: string;
};

export function PricingModal({
  open,
  onOpenChange,
  featureLabel = "AI moodboards",
}: Props) {
  const [cadence, setCadence] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signedIn = typeof window !== "undefined" && !!getToken();
  const selected = PLANS[cadence];

  async function upgrade() {
    if (!signedIn) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ checkoutUrl: string }>("/billing/checkout", {
        method: "POST",
        body: { cadence },
      });
      window.location.href = res.checkoutUrl;
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Checkout failed",
      );
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-sm" showCloseButton>
        <DialogHeader>
          <DialogTitle className="font-display text-xl tracking-tight">
            Picko Pro
          </DialogTitle>
          <DialogDescription>
            Unlock {featureLabel}, AI presentations, and more styling power.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 text-sm text-foreground/80">
          <li className="flex gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--signal)]" />
            AI moodboard copy from your references
          </li>
          <li className="flex gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--signal)]" />
            Motion export (Ken Burns story clip)
          </li>
          <li className="flex gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--signal)]" />
            Generate presentation from a board
          </li>
          <li className="flex gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--signal)]" />
            Priority try-on when quotas are tight
          </li>
        </ul>

        <div className="flex gap-2">
          {(Object.keys(PLANS) as Array<keyof typeof PLANS>).map((key) => {
            const plan = PLANS[key];
            const active = cadence === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCadence(key)}
                className={`flex-1 rounded-sm border px-3 py-2.5 text-left text-sm transition ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/15 hover:border-foreground/40"
                }`}
              >
                <div className="font-medium">{plan.label}</div>
                <div className="mt-1 text-base font-semibold tracking-tight">
                  {plan.ngn}
                  <span className="text-xs font-normal opacity-70">
                    {plan.period}
                  </span>
                </div>
                <div className="opacity-80">{plan.usd}{plan.period}</div>
                <div className="mt-1 text-xs opacity-70">{plan.note}</div>
              </button>
            );
          })}
        </div>

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <DialogFooter className="border-0 bg-transparent p-0 sm:justify-stretch">
          {signedIn ? (
            <Button
              type="button"
              className="h-11 w-full rounded-sm bg-[var(--signal)] font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
              disabled={loading}
              onClick={() => void upgrade()}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Opening checkout…
                </>
              ) : (
                `Upgrade · ${selected.ngn}${selected.period}`
              )}
            </Button>
          ) : (
            <Button
              asChild
              className="h-11 w-full rounded-sm bg-foreground font-semibold tracking-wide uppercase text-background"
            >
              <Link href={`/login?next=${encodeURIComponent("/inspo")}`}>
                Sign in to upgrade
              </Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
