"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Clapperboard,
  Loader2,
  Presentation,
  Sparkles,
  Wand2,
} from "lucide-react";
import { api, ApiError, getToken } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { PICKO_PRO_PLANS, type PickoProCadence } from "@/lib/pricing";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureLabel?: string;
};

const FEATURES = [
  {
    icon: Wand2,
    title: "AI moodboards",
    body: "Board copy shaped from your references",
  },
  {
    icon: Clapperboard,
    title: "Motion export",
    body: "Ken Burns story clip ready to share",
  },
  {
    icon: Presentation,
    title: "Presentations",
    body: "Turn a board into a client-ready deck",
  },
  {
    icon: Sparkles,
    title: "Priority try-on",
    body: "Stay ahead when quotas get tight",
  },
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
    if (open) setSignedIn(!!getToken());
  }, [open]);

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
      <DialogContent
        showCloseButton
        className="gap-0 overflow-hidden rounded-2xl border-0 bg-[color-mix(in_srgb,var(--paper)_92%,white)] p-0 ring-1 ring-foreground/10 sm:max-w-lg"
      >
        <div className="relative overflow-hidden bg-[var(--ink)] px-6 pt-6 pb-7 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-[var(--signal)]/35 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-8 size-40 rounded-full bg-white/10 blur-3xl"
          />
          <DialogHeader className="relative gap-3 text-left">
            <Badge className="w-fit rounded-full border-0 bg-white/12 px-2.5 text-[0.65rem] font-semibold tracking-[0.14em] text-white uppercase hover:bg-white/12">
              Picko Pro
            </Badge>
            <DialogTitle className="font-display text-2xl font-semibold tracking-tight text-white md:text-[1.7rem]">
              Unlock {featureLabel}
            </DialogTitle>
            <DialogDescription className="max-w-sm text-[0.95rem] leading-relaxed text-white/65">
              Free stays free for classic boards. Pro is for AI, motion, and
              presentation when the brief needs more.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 px-6 py-5">
          <ul className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="flex gap-3 rounded-xl border border-foreground/8 bg-white/70 px-3.5 py-3"
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--signal)_12%,white)] text-[var(--signal)]">
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium tracking-tight text-foreground">
                    {title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <Separator className="bg-foreground/8" />

          <div className="space-y-2.5">
            <Label className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Choose a plan
            </Label>
            <RadioGroup
              value={cadence}
              onValueChange={(value) => setCadence(value as PickoProCadence)}
              className="grid gap-2.5 sm:grid-cols-2"
            >
              {(Object.keys(PICKO_PRO_PLANS) as PickoProCadence[]).map((key) => {
                const plan = PICKO_PRO_PLANS[key];
                const active = cadence === key;
                return (
                  <Label
                    key={key}
                    htmlFor={`plan-${key}`}
                    className="cursor-pointer"
                  >
                    <Card
                      size="sm"
                      className={`h-full transition duration-200 ${
                        active
                          ? "bg-white ring-2 ring-[var(--ink)]"
                          : "bg-white/55 ring-foreground/8 hover:ring-foreground/18"
                      }`}
                    >
                      <CardHeader className="gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <RadioGroupItem
                              id={`plan-${key}`}
                              value={key}
                              className="border-foreground/25 data-checked:border-[var(--ink)] data-checked:bg-[var(--ink)]"
                            />
                            <CardTitle className="font-display text-sm font-semibold tracking-tight">
                              {plan.label}
                            </CardTitle>
                          </div>
                          {key === "yearly" && (
                            <Badge
                              variant="secondary"
                              className="rounded-full bg-[color-mix(in_srgb,var(--signal)_12%,white)] text-[0.65rem] text-[var(--signal)]"
                            >
                              Best value
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-foreground">
                          <span className="font-display text-xl font-semibold tracking-tight text-foreground">
                            {plan.ngn}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {plan.period}
                          </span>
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-xs text-muted-foreground">
                          {plan.usd}
                          {plan.period}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          {active ? (
                            <Check className="size-3 text-[var(--signal)]" />
                          ) : null}
                          {plan.note}
                        </p>
                      </CardContent>
                    </Card>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>

          {error && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 rounded-none border-t border-foreground/8 bg-white/70 p-4 sm:flex-col sm:space-x-0">
          {signedIn ? (
            <Button
              type="button"
              disabled={loading}
              onClick={() => void upgrade()}
              className="group h-11 w-full justify-between gap-3 rounded-full bg-[var(--ink)] py-1.5 pr-1.5 pl-5 text-sm font-medium tracking-wide text-white hover:bg-[color-mix(in_srgb,var(--ink)_88%,white)]"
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
                    Upgrade · {selected.ngn}
                    {selected.period}
                  </span>
                  <span className="flex size-7 items-center justify-center rounded-full bg-[var(--signal)] transition group-hover:scale-110">
                    <ArrowUpRight className="size-3.5" />
                  </span>
                </>
              )}
            </Button>
          ) : (
            <Button
              asChild
              className="group h-11 w-full justify-between gap-3 rounded-full bg-[var(--ink)] py-1.5 pr-1.5 pl-5 text-sm font-medium tracking-wide text-white hover:bg-[color-mix(in_srgb,var(--ink)_88%,white)]"
            >
              <Link href={`/login?next=${encodeURIComponent("/#pricing")}`}>
                Sign in to upgrade
                <span className="flex size-7 items-center justify-center rounded-full bg-[var(--signal)]">
                  <ArrowUpRight className="size-3.5" />
                </span>
              </Link>
            </Button>
          )}
          <p className="text-center text-[0.7rem] text-muted-foreground">
            Cancel anytime. Classic boards stay free.
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
