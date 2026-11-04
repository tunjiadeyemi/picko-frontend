export const PICKO_PRO_PLANS = {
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

export type PickoProCadence = keyof typeof PICKO_PRO_PLANS;

/** Flip on when Bachs / payments are ready for production. */
export const PRO_CHECKOUT_ENABLED = false;

/** Free boards stay small; Pro can pin every carousel slide. */
export const FREE_MAX_REFERENCES = 6;

/** Pro is unlimited in product copy; Infinity for client checks. */
export function maxReferences(isPro: boolean): number {
  return isPro ? Number.POSITIVE_INFINITY : FREE_MAX_REFERENCES;
}

export function referencesAtCap(count: number, isPro: boolean): boolean {
  return count >= maxReferences(isPro);
}
