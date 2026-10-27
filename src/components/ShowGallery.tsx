"use client";

import type { GalleryItem } from "@/lib/types";
import { useIsMobile } from "@/hooks/useIsMobile";
import { MobileShowRails } from "@/components/MobileShowRails";
import { ParallaxScroll } from "@/components/ParallaxScroll";

type ShowGalleryProps = {
  items: GalleryItem[];
  search?: string;
  aestheticLabel?: string;
};

export function ShowGallery({
  items,
  search,
  aestheticLabel,
}: ShowGalleryProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    const vibe =
      aestheticLabel && aestheticLabel !== "mixed"
        ? aestheticLabel.charAt(0).toUpperCase() + aestheticLabel.slice(1)
        : null;
    const labels: [string, string, string] = search
      ? [`“${search}”`, "More matches", "Keep going"]
      : vibe
        ? [vibe, "Adjacent cuts", "Keep going"]
        : ["Now showing", "More looks", "Keep going"];

    return <MobileShowRails items={items} labels={labels} />;
  }

  return <ParallaxScroll items={items} />;
}
