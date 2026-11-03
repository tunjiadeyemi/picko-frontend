import type { Metadata } from "next";
import localFont from "next/font/local";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { cn } from "@/lib/utils";
import "./globals.css";

/**
 * Self-hosted via next/font/local (not next/font/google).
 * Avoids intermittent Vercel/Turbopack failures when Google returns
 * extensionless `/l/font?kit=…` URLs (next.js#99114).
 */
const sans = localFont({
  src: [
    {
      path: "./fonts/dm-sans-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/dm-sans-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/dm-sans-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/dm-sans-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
});

const display = localFont({
  src: [
    {
      path: "./fonts/unbounded-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/unbounded-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/unbounded-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
});

const accent = localFont({
  src: [
    {
      path: "./fonts/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-accent",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Picko — moodboard curator",
  description:
    "Curate outfits and visual briefs on a shareable moodboard. Pin refs, edit the board, track goals — fashion-first, open to any industry.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full antialiased font-sans",
        sans.variable,
        display.variable,
        accent.variable,
      )}
    >
      <body className="flex min-h-full flex-col">
        <SmoothScroll />
        <Nav />
        {/* Offset for fixed nav (~3.5rem + border) */}
        <div className="flex-1 pt-14 bg-[color-mix(in_srgb,var(--mist)_70%,white)]">{children}</div>
      </body>
    </html>
  );
}
