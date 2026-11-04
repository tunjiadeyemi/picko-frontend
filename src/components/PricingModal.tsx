"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Loader2 } from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import {
  PICKO_PRO_PLANS,
  PRO_CHECKOUT_ENABLED,
  type PickoProCadence,
} from "@/lib/pricing";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureLabel?: string;
};

const FEATURES = [
  "Unlimited references & Instagram carousel slides",
  "AI moodboard copy from your references",
  "Motion export (story WebM)",
  "Generate presentations from a board",
  "Priority try-on when quotas are tight",
] as const;

export function PricingModal({
  open,
  onOpenChange,
  featureLabel = "AI moodboards",
}: Props) {
  const [cadence, setCadence] = useState<PickoProCadence>("yearly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const selected = PICKO_PRO_PLANS[cadence];

  useEffect(() => {
    if (open) {
      setSignedIn(!!getToken());
      setError(null);
    }
  }, [open]);

  async function upgrade() {
    if (!PRO_CHECKOUT_ENABLED) {
      setError("Pro checkout is paused for now — check back soon.");
      return;
    }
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
      <DialogContent
        showCloseButton
        className="gap-0 overflow-hidden rounded-2xl border border-foreground/10 bg-[color-mix(in_srgb,var(--paper)_96%,white)] p-0 shadow-[0_24px_80px_-32px_rgba(12,14,18,0.45)] sm:max-w-[26rem]"
      >
        <DialogHeader className="gap-2 px-6 pt-6 pb-5 text-left">
          <Badge
            variant="secondary"
            className="w-fit rounded-full border border-foreground/8 bg-white px-2.5 text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
          >
            Picko Pro
          </Badge>
          <DialogTitle className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Unlock {featureLabel}
          </DialogTitle>
          <DialogDescription className="text-[0.9rem] leading-relaxed text-muted-foreground">
            Classic boards stay free. Pro unlocks unlimited references, AI,
            motion, and presentations.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 pb-5">
          <ul className="space-y-2.5">
            {FEATURES.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--signal)_14%,white)] text-[var(--signal)]">
                  <Check className="size-3 stroke-[2.5]" />
                </span>
                <span className="leading-snug text-foreground/85">{item}</span>
              </li>
            ))}
          </ul>

          <Separator className="bg-foreground/8" />

          <RadioGroup
            value={cadence}
            onValueChange={(value) => setCadence(value as PickoProCadence)}
            className="gap-2"
          >
            {(Object.keys(PICKO_PRO_PLANS) as PickoProCadence[]).map((key) => {
              const plan = PICKO_PRO_PLANS[key];
              const active = cadence === key;
              return (
                <Label
                  key={key}
                  htmlFor={`plan-${key}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3.5 py-3.5 transition ${
                    active
                      ? "border-[var(--ink)] shadow-[0_1px_0_rgba(12,14,18,0.04)]"
                      : "border-foreground/10 hover:border-foreground/25"
                  }`}
                >
                  <RadioGroupItem
                    id={`plan-${key}`}
                    value={key}
                    className="border-foreground/25 data-checked:border-[var(--ink)] data-checked:bg-[var(--ink)]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold tracking-tight">
                        {plan.label}
                      </span>
                      {key === "yearly" && (
                        <Badge className="rounded-full border-0 bg-[color-mix(in_srgb,var(--signal)_12%,white)] px-2 text-[0.65rem] font-semibold text-[var(--signal)] hover:bg-[color-mix(in_srgb,var(--signal)_12%,white)]">
                          Save 2 months
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {plan.note}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-base font-semibold tracking-tight tabular-nums">
                      {plan.ngn}
                    </p>
                    <p className="text-[0.7rem] text-muted-foreground tabular-nums">
                      {plan.usd}
                      {plan.period}
                    </p>
                  </div>
                </Label>
              );
            })}
          </RadioGroup>

          {error && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 flex-col gap-2.5 rounded-none border-t border-foreground/8 bg-white/80 p-5 sm:flex-col sm:space-x-0">
          {!PRO_CHECKOUT_ENABLED ? (
            <Button
              type="button"
              disabled
              className="h-11 w-full rounded-full bg-foreground/15 text-sm font-medium text-foreground/55"
            >
              Checkout coming soon
            </Button>
          ) : signedIn ? (
            <Button
              type="button"
              disabled={loading}
              onClick={() => void upgrade()}
              className="group h-11 w-full justify-between gap-3 rounded-full bg-[var(--ink)] py-1.5 pr-1.5 pl-5 text-sm font-medium text-white hover:bg-[color-mix(in_srgb,var(--ink)_88%,white)]"
            >
              {loading ? (
                <>
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="animate-spin" />
                    Opening checkout…
                  </span>
                  <span className="size-7" />
                </>
              ) : (
                <>
                  <span>
                    Continue · {selected.ngn}
                    {selected.period}
                  </span>
                  <span className="flex size-7 items-center justify-center rounded-full bg-[var(--signal)] transition group-hover:scale-105">
                    <ArrowUpRight className="size-3.5" />
                  </span>
                </>
              )}
            </Button>
          ) : (
            <Button
              asChild
              className="group h-11 w-full justify-between gap-3 rounded-full bg-[var(--ink)] py-1.5 pr-1.5 pl-5 text-sm font-medium text-white hover:bg-[color-mix(in_srgb,var(--ink)_88%,white)]"
            >
              <Link href={`/login?next=${encodeURIComponent("/#pricing")}`}>
                Sign in to upgrade
                <span className="flex size-7 items-center justify-center rounded-full bg-[var(--signal)]">
                  <ArrowUpRight className="size-3.5" />
                </span>
              </Link>
            </Button>
          )}
          <p className="text-center text-[0.7rem] leading-relaxed text-muted-foreground">
            {PRO_CHECKOUT_ENABLED
              ? "Cancel anytime. Classic boards stay free."
              : "Payments are paused while we finish billing — Pro stays free to preview."}
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
