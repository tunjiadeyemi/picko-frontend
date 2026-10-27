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
