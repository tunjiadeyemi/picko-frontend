import type { Metadata } from "next";
import { DM_Sans, Unbounded } from "next/font/google";
import { Nav } from "@/components/Nav";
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
  title: "Picko — virtual try-on shop",
  description: "Upload products, save one fittings photo, try anything on.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full antialiased font-sans", sans.variable, display.variable)}
    >
      <body className="flex min-h-full flex-col">
        <Nav />
        {/* Offset for fixed nav (~3.5rem + border) */}
        <div className="flex-1 pt-14">{children}</div>
      </body>
    </html>
  );
}
