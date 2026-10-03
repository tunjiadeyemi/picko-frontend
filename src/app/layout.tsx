import type { Metadata } from "next";
import { Geist, Syne } from "next/font/google";
import { Nav } from "@/components/Nav";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const display = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Picko — virtual try-on shop",
  description: "Upload products, save one fittings photo, try anything on.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full antialiased font-sans", geist.variable, display.variable)}
    >
      <body className="flex min-h-full flex-col">
        <Nav />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
