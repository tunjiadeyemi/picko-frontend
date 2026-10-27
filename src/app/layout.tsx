import type { Metadata } from "next";
import { DM_Sans, Unbounded } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Picko — moodboard curator",
  description:
    "Curate outfits and visual briefs on a shareable moodboard. Pin refs, edit the board, track goals — fashion-first, open to any industry.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full antialiased font-sans", sans.variable, display.variable)}
    >
      <body className="flex min-h-full flex-col">
        <SmoothScroll />
        <Nav />
        {/* Offset for fixed nav (~3.5rem + border) */}
        <div className="flex-1 pt-14">{children}</div>
      </body>
    </html>
  );
}
