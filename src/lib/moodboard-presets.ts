import type {
  MoodboardLayoutItem,
  MoodboardResult,
  ServiceCategory,
  ServiceSlot,
} from "@/lib/types";
import { MOODBOARD_FONTS } from "@/lib/moodboard-icons";

export const SERVICE_CATEGORIES: {
  id: ServiceCategory;
  label: string;
}[] = [
  { id: "photographer", label: "Photo" },
  { id: "florist", label: "Florist" },
  { id: "venue", label: "Venue" },
  { id: "caterer", label: "Catering" },
  { id: "dj", label: "Music" },
  { id: "makeup", label: "Beauty" },
  { id: "planner", label: "Planner" },
  { id: "dress", label: "Attire" },
  { id: "other", label: "Other" },
];

export function serviceCategoryLabel(id?: ServiceCategory | null) {
  return SERVICE_CATEGORIES.find((c) => c.id === id)?.label || "Service";
}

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

/** Guide frames + empty service cards for wedding vendor boards. */
export const WEDDING_SERVICE_SLOTS: {
  id: ServiceSlot;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}[] = [
  { id: "photographer", label: "Photo", x: 3, y: 14, w: 22, h: 36 },
  { id: "florist", label: "Florist", x: 27, y: 14, w: 22, h: 36 },
  { id: "venue", label: "Venue", x: 51, y: 14, w: 22, h: 36 },
  { id: "caterer", label: "Catering", x: 75, y: 14, w: 22, h: 36 },
  { id: "dj", label: "Music", x: 3, y: 54, w: 22, h: 36 },
  { id: "makeup", label: "Beauty", x: 27, y: 54, w: 22, h: 36 },
  { id: "planner", label: "Planner", x: 51, y: 54, w: 22, h: 36 },
  { id: "dress", label: "Attire", x: 75, y: 54, w: 22, h: 36 },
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

/** Append wedding service slot guides + empty pins (skips slots already present). */
export function buildWeddingTemplateAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const usedSlots = new Set(
    existing
      .map((i) => i.serviceSlot)
      .filter((s): s is ServiceSlot => Boolean(s)),
  );
  const additions: MoodboardLayoutItem[] = [];
  let z = startZ;

  if (!existing.some((i) => i.type === "text" && i.label === "Wedding")) {
    additions.push({
      id: crypto.randomUUID(),
      type: "text",
      x: 3,
      y: 3,
      w: 50,
      h: 8,
      z: ++z,
      text: "Wedding services",
      label: "Wedding",
      color: "#0C0E12",
      fontFamily: MOODBOARD_FONTS[2]?.family || MOODBOARD_FONTS[0].family,
      isStickyNote: false,
    });
  }

  for (const slot of WEDDING_SERVICE_SLOTS) {
    if (usedSlots.has(slot.id)) continue;
    additions.push({
      id: crypto.randomUUID(),
      type: "frame",
      x: slot.x,
      y: slot.y,
      w: slot.w,
      h: slot.h,
      z: 1,
      bg: "transparent",
      color: "transparent",
      label: slot.label,
      serviceSlot: slot.id,
    });
    additions.push({
      id: crypto.randomUUID(),
      type: "service",
      x: slot.x + 1.2,
      y: slot.y + 4,
      w: slot.w - 2.4,
      h: slot.h - 6,
      z: ++z,
      label: slot.label,
      serviceCategory: slot.id,
      serviceSlot: slot.id,
      serviceHandle: "",
      serviceUrl: "",
      serviceNotes: "",
      bg: "#F7F6F2",
      color: "#0C0E12",
      rotate: slot.id.charCodeAt(0) % 2 === 0 ? -1.2 : 1.1,
    });
  }

  return additions;
}

/** Numbered storyboard / sequence frames (4×3). */
export const STORYBOARD_FRAMES: {
  index: number;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}[] = Array.from({ length: 12 }, (_, i) => {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return {
    index: i + 1,
    label: String(i + 1).padStart(2, "0"),
    x: 3 + col * 24,
    y: 14 + row * 28,
    w: 22,
    h: 24,
  };
});

export function buildStoryboardTemplateAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const used = new Set(
    existing
      .map((i) => i.sequenceIndex)
      .filter((n): n is number => typeof n === "number"),
  );
  const additions: MoodboardLayoutItem[] = [];
  let z = startZ;

  if (!existing.some((i) => i.type === "text" && i.label === "Storyboard")) {
    additions.push({
      id: crypto.randomUUID(),
      type: "text",
      x: 3,
      y: 3,
      w: 55,
      h: 8,
      z: ++z,
      text: "Sequence",
      label: "Storyboard",
      color: "#0C0E12",
      fontFamily: MOODBOARD_FONTS[0].family,
      isStickyNote: false,
    });
  }

  for (const frame of STORYBOARD_FRAMES) {
    if (used.has(frame.index)) continue;
    additions.push({
      id: crypto.randomUUID(),
      type: "frame",
      x: frame.x,
      y: frame.y,
      w: frame.w,
      h: frame.h,
      z: 1,
      bg: "transparent",
      color: "transparent",
      label: frame.label,
      sequenceIndex: frame.index,
    });
  }

  return additions;
}
