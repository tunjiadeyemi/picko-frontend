import type { MoodboardLayoutItem, MoodboardResult } from "@/lib/types";
import { MOODBOARD_FONTS } from "@/lib/moodboard-icons";

export type AestheticPreset = {
  id: string;
  label: string;
  palette: string[];
  fontFamily: string;
  /** Soft rearrange of existing items into a vibe layout */
  arrange: (items: MoodboardLayoutItem[]) => MoodboardLayoutItem[];
};

function stackImages(
  items: MoodboardLayoutItem[],
  cols: number,
  startY: number,
): MoodboardLayoutItem[] {
  const images = items.filter((i) => i.type === "image");
  const others = items.filter((i) => i.type !== "image");
  const gap = 2;
  const w = (96 - gap * (cols - 1)) / cols;
  const h = w * 1.15;
  const placed = images.map((img, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      ...img,
      x: 2 + col * (w + gap),
      y: startY + row * (h + gap),
      w,
      h: Math.min(h, 40),
      z: 10 + i,
    };
  });
  return [...others, ...placed];
}

export const AESTHETIC_PRESETS: AestheticPreset[] = [
  {
    id: "minimal",
    label: "Minimal",
    palette: ["#0C0E12", "#FFFFFF", "#E6E8ED", "#5A6170"],
    fontFamily: MOODBOARD_FONTS[0].family,
    arrange: (items) => stackImages(items, 2, 8),
  },
  {
    id: "glam",
    label: "Glam",
    palette: ["#0C0E12", "#C4A574", "#E85D75", "#FFFFFF"],
    fontFamily: MOODBOARD_FONTS[1].family,
    arrange: (items) => stackImages(items, 1, 6),
  },
  {
    id: "street",
    label: "Street",
    palette: ["#0C0E12", "#FF3B1F", "#F5D76E", "#E6E8ED"],
    fontFamily: MOODBOARD_FONTS[0].family,
    arrange: (items) => stackImages(items, 3, 4),
  },
  {
    id: "romantic",
    label: "Romantic",
    palette: ["#E85D75", "#FFFFFF", "#C4A574", "#7DCFB6"],
    fontFamily: MOODBOARD_FONTS[2].family,
    arrange: (items) => stackImages(items, 2, 10),
  },
  {
    id: "office",
    label: "Office",
    palette: ["#0C0E12", "#5A6170", "#E6E8ED", "#3D8BFF"],
    fontFamily: MOODBOARD_FONTS[0].family,
    arrange: (items) => stackImages(items, 2, 6),
  },
  {
    id: "evening",
    label: "Evening",
    palette: ["#0C0E12", "#7B61FF", "#C4A574", "#FFFFFF"],
    fontFamily: MOODBOARD_FONTS[1].family,
    arrange: (items) => stackImages(items, 2, 5),
  },
];

export const OUTFIT_ZONES: {
  id: NonNullable<MoodboardLayoutItem["zone"]>;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Kept for legacy; zones render as outline guides, not filled panels. */
  bg: string;
}[] = [
  { id: "top", label: "Top", x: 4, y: 4, w: 44, h: 28, bg: "transparent" },
  { id: "bottom", label: "Bottom", x: 52, y: 4, w: 44, h: 28, bg: "transparent" },
  { id: "layer", label: "Layer", x: 4, y: 36, w: 44, h: 26, bg: "transparent" },
  { id: "shoes", label: "Shoes", x: 52, y: 36, w: 44, h: 26, bg: "transparent" },
  { id: "bag", label: "Bag", x: 28, y: 66, w: 44, h: 28, bg: "transparent" },
];

export function applyAestheticPreset(
  board: MoodboardResult,
  items: MoodboardLayoutItem[],
  presetId: string,
): { board: MoodboardResult; items: MoodboardLayoutItem[] } {
  const preset = AESTHETIC_PRESETS.find((p) => p.id === presetId);
  if (!preset) return { board, items };
  const nextItems = preset.arrange(items).map((i) =>
    i.type === "text" ? { ...i, fontFamily: preset.fontFamily } : i,
  );
  return {
    board: {
      ...board,
      aesthetic: preset.id,
      palette: preset.palette,
      layout: nextItems,
    },
    items: nextItems,
  };
}
