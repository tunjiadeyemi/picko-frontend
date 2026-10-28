import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif, Unbounded } from "next/font/google";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { cn } from "@/lib/utils";
import "./globals.css";

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const display = Unbounded({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const accent = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-accent",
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
