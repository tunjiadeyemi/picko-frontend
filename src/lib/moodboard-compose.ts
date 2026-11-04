import { extractPaletteFromImageUrl } from "@/lib/extract-palette";
import { mediaDisplayUrl } from "@/lib/api";
import { MOODBOARD_FONTS } from "@/lib/moodboard-icons";
import { isImmobileItem } from "@/lib/moodboard-layout";
import type {
  CollageDensity,
  MoodboardLayoutItem,
  MoodboardResult,
} from "@/lib/types";

type Slot = {
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  rotate?: number;
};

const BASE_SLOTS: Record<number, Slot[]> = {
  1: [{ x: 12, y: 10, w: 40, h: 52, z: 8 }],
  2: [
    { x: 6, y: 10, w: 36, h: 48, z: 8 },
    { x: 48, y: 16, w: 34, h: 44, z: 10, rotate: -2 },
  ],
  3: [
    { x: 4, y: 8, w: 34, h: 44, z: 8 },
    { x: 42, y: 10, w: 30, h: 36, z: 10, rotate: 1.8 },
    { x: 28, y: 48, w: 32, h: 38, z: 12, rotate: -2.4 },
  ],
  4: [
    { x: 4, y: 6, w: 30, h: 38, z: 8 },
    { x: 38, y: 8, w: 28, h: 34, z: 10, rotate: 2 },
    { x: 6, y: 48, w: 28, h: 36, z: 11, rotate: -1.6 },
    { x: 40, y: 46, w: 30, h: 38, z: 12, rotate: 1.4 },
  ],
  5: [
    { x: 3, y: 5, w: 26, h: 34, z: 8 },
    { x: 32, y: 6, w: 24, h: 30, z: 9, rotate: 1.5 },
    { x: 60, y: 10, w: 22, h: 28, z: 10, rotate: -2 },
    { x: 5, y: 44, w: 24, h: 32, z: 11, rotate: -1.2 },
    { x: 34, y: 46, w: 28, h: 36, z: 12, rotate: 2.2 },
  ],
  6: [
    { x: 3, y: 4, w: 24, h: 32, z: 8 },
    { x: 30, y: 5, w: 22, h: 28, z: 9, rotate: 1.6 },
    { x: 56, y: 6, w: 22, h: 28, z: 10, rotate: -2 },
    { x: 5, y: 40, w: 22, h: 30, z: 11, rotate: -1 },
    { x: 30, y: 42, w: 24, h: 32, z: 12, rotate: 2 },
    { x: 58, y: 44, w: 22, h: 30, z: 13, rotate: -1.4 },
  ],
};

const SCRAPBOOK_JITTER = [2.2, -2.6, 1.8, -2.1, 2.9, -1.7, 2.4, -2.3];

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function slotsForCount(count: number, density: CollageDensity): Slot[] {
  const n = Math.max(1, count);
  if (n <= 6 && BASE_SLOTS[n]) {
    return BASE_SLOTS[n]!.map((s) => ({ ...s }));
  }
  // Overflow → denser grid
  const cols = density === "sparse" ? 2 : density === "editorial" ? 3 : 4;
  const gap = density === "scrapbook" ? 1.5 : 2;
  const w = (92 - gap * (cols - 1)) / cols;
  const h = density === "sparse" ? w * 1.25 : w * 1.15;
  return Array.from({ length: n }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      x: 3 + col * (w + gap),
      y: 6 + row * (h + gap),
      w,
      h: Math.min(h, 36),
      z: 8 + i,
      rotate:
        density === "scrapbook"
          ? SCRAPBOOK_JITTER[i % SCRAPBOOK_JITTER.length]
          : density === "editorial" && i % 2
            ? i % 4 === 1
              ? 1.6
              : -1.4
            : undefined,
    };
  });
}

function isLayoutImage(item: MoodboardLayoutItem): boolean {
  return item.type === "image" && Boolean(item.imageUrl) && !isImmobileItem(item);
}

function isChrome(
  item: MoodboardLayoutItem,
): boolean {
  return (
    item.type === "text" ||
    item.type === "checklist" ||
    item.type === "swatch" ||
    item.type === "icon"
  );
}

function isFillTarget(item: MoodboardLayoutItem): boolean {
  if (item.type === "service") return true;
  if (item.type !== "frame") return false;
  return Boolean(item.serviceSlot || item.zone || item.sequenceIndex);
}

/** Rearrange movable images (+ soft pack chrome) into a density layout. */
export function applyAutoLayout(
  items: MoodboardLayoutItem[],
  density: CollageDensity,
): MoodboardLayoutItem[] {
  const images = items.filter(isLayoutImage);
  const chrome = items.filter(isChrome);
  const anchors = items.filter(
    (i) => !isLayoutImage(i) && !isChrome(i),
  );

  const slots = slotsForCount(Math.max(images.length, 1), density);
  const nextImages = images.map((img, i) => {
    const slot = slots[i] ?? slots[slots.length - 1]!;
    const rotate =
      density === "scrapbook"
        ? (slot.rotate ?? 0) +
          (SCRAPBOOK_JITTER[i % SCRAPBOOK_JITTER.length] ?? 0) * 0.35
        : density === "editorial"
          ? slot.rotate
          : undefined;
    return {
      ...img,
      x: slot.x,
      y: slot.y,
      w: slot.w,
      h: slot.h,
      z: slot.z ?? 8 + i,
      rotate,
      isCover: i === 0 ? true : img.isCover && i === 0,
      cardStyle:
        density === "scrapbook"
          ? img.cardStyle ?? "polaroid"
          : density === "sparse"
            ? "plain"
            : img.cardStyle,
    };
  });
  // Only first image is cover after auto-layout
  const normalizedImages = nextImages.map((img, i) => ({
    ...img,
    isCover: i === 0,
  }));

  const swatches = chrome.filter((i) => i.type === "swatch");
  const notes = chrome.filter(
    (i) =>
      i.type === "text" ||
      i.type === "checklist" ||
      i.type === "icon",
  );

  const packedSwatches = swatches.map((s, i) => ({
    ...s,
    x: 87,
    y: clamp(5 + i * 8.5, 4, 88),
    w: 10,
    h: 7,
    z: 20 + i,
    rotate:
      density === "scrapbook" ? (i % 2 === 0 ? -3 : 2.5) : undefined,
  }));

  const noteBand =
    density === "sparse"
      ? [
          { x: 58, y: 62, w: 26, h: 14 },
          { x: 58, y: 78, w: 26, h: 14 },
          { x: 58, y: 46, w: 26, h: 12 },
        ]
      : [
          { x: 4, y: 78, w: 28, h: 14 },
          { x: 36, y: 80, w: 28, h: 12 },
          { x: 68, y: 78, w: 26, h: 14 },
          { x: 4, y: 64, w: 24, h: 12 },
        ];

  const packedNotes = notes.map((n, i) => {
    if (n.type === "icon") {
      return {
        ...n,
        x: 4 + (i % 4) * 7,
        y: 90,
        w: 6,
        h: 6,
        z: 24 + i,
        rotate: i % 2 === 0 ? -8 : 6,
      };
    }
    const slot = noteBand[i % noteBand.length]!;
    const row = Math.floor(i / noteBand.length);
    return {
      ...n,
      x: slot.x,
      y: clamp(slot.y - row * 16, 2, 88),
      w: slot.w,
      h: n.type === "checklist" ? Math.max(slot.h, 16) : slot.h,
      z: 16 + i,
      rotate:
        density === "scrapbook"
          ? i % 2 === 0
            ? -1.8
            : 1.6
          : density === "editorial"
            ? slot.x < 40
              ? -1.2
              : 1.4
            : undefined,
    };
  });

  return [...anchors, ...normalizedImages, ...packedSwatches, ...packedNotes];
}

export function listFillTargets(
  items: MoodboardLayoutItem[],
): MoodboardLayoutItem[] {
  return items.filter(isFillTarget);
}

/**
 * Place a source image into a template slot (frame or service card).
 * — service: sets card imageUrl
 * — frame: moves the image to the frame bounds and tags slot meta
 */
export function fillSlotFromImage(
  items: MoodboardLayoutItem[],
  imageId: string,
  targetId: string,
): MoodboardLayoutItem[] | null {
  const source = items.find((i) => i.id === imageId && i.type === "image");
  const target = items.find((i) => i.id === targetId);
  if (!source?.imageUrl || !target || !isFillTarget(target)) return null;

  if (target.type === "service") {
    return items.map((i) => {
      if (i.id === target.id) {
        return {
          ...i,
          imageUrl: source.imageUrl,
          originalImageUrl: source.originalImageUrl || source.imageUrl,
          label: i.label || source.label || serviceLabel(i),
        };
      }
      // Optional: tuck source under / mark used
      if (i.id === source.id) {
        return {
          ...i,
          opacity: 0.35,
          underlay: true,
          z: Math.min(i.z, 4),
          label: i.label?.includes("· used")
            ? i.label
            : `${i.label || "Ref"} · used`,
        };
      }
      return i;
    });
  }

  // Frame guide → snap image into frame
  return items.map((i) => {
    if (i.id !== source.id) return i;
    return {
      ...i,
      x: target.x + 1,
      y: target.y + 3,
      w: Math.max(target.w - 2, 8),
      h: Math.max(target.h - 5, 10),
      z: Math.max(target.z + 2, 10),
      opacity: 1,
      underlay: false,
      serviceSlot: target.serviceSlot ?? i.serviceSlot,
      zone: target.zone ?? i.zone,
      sequenceIndex: target.sequenceIndex ?? i.sequenceIndex,
      slot: target.zone ?? i.slot,
      label:
        i.label ||
        target.label ||
        (target.sequenceIndex
          ? `Frame ${String(target.sequenceIndex).padStart(2, "0")}`
          : "Filled"),
      rotate: undefined,
    };
  });
}

/** Fill empty service/frame slots in order from selected (or all) images. */
export function autoFillEmptySlots(
  items: MoodboardLayoutItem[],
  imageIds?: string[],
): MoodboardLayoutItem[] {
  const sources = items.filter(
    (i) =>
      i.type === "image" &&
      i.imageUrl &&
      (!imageIds?.length || imageIds.includes(i.id)),
  );
  const targets = listFillTargets(items).filter((t) => {
    if (t.type === "service") return !t.imageUrl;
    // Frame empty if no image roughly occupying it
    return !items.some(
      (i) =>
        i.type === "image" &&
        i.imageUrl &&
        Math.abs(i.x - t.x) < 4 &&
        Math.abs(i.y - t.y) < 6 &&
        Math.abs(i.w - t.w) < 8,
    );
  });

  const n = Math.min(sources.length, targets.length);
  if (n === 0) return items;
  let next = items;
  for (let i = 0; i < n; i++) {
    const filled = fillSlotFromImage(next, sources[i]!.id, targets[i]!.id);
    if (filled) next = filled;
  }
  return next;
}

function serviceLabel(item: MoodboardLayoutItem) {
  return item.label || item.serviceCategory || "Service";
}

function pickFontForPalette(palette: string[]): string {
  const hex = palette[0] || "#888888";
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const warm = r > b + 25 && r > g;
  if (warm && lum > 0.35) {
    return MOODBOARD_FONTS[2]?.family || MOODBOARD_FONTS[0].family; // serif
  }
  if (lum < 0.28 || Math.max(r, g, b) - Math.min(r, g, b) > 90) {
    return MOODBOARD_FONTS[1]?.family || MOODBOARD_FONTS[0].family; // display
  }
  return MOODBOARD_FONTS[0].family;
}

function tint(hex: string, amount = 0.22): string {
  return `color-mix(in srgb, ${hex} ${Math.round(amount * 100)}%, #fff)`;
}

export type MoodSyncResult = {
  items: MoodboardLayoutItem[];
  boardPatch: Partial<MoodboardResult>;
  palette: string[];
};

/** Pull palette (+ font) from cover/selected image and restyle board chrome. */
export async function syncMoodFromImage(
  items: MoodboardLayoutItem[],
  board: MoodboardResult,
  sourceImageId?: string | null,
): Promise<MoodSyncResult> {
  const cover =
    (sourceImageId &&
      items.find((i) => i.id === sourceImageId && i.type === "image")) ||
    items.find((i) => i.type === "image" && i.isCover && i.imageUrl) ||
    items.find((i) => i.type === "image" && i.imageUrl);

  if (!cover?.imageUrl) {
    throw new Error("Select or add an image to sync mood from");
  }

  const palette = await extractPaletteFromImageUrl(
    mediaDisplayUrl(cover.imageUrl),
    5,
  );
  const font = pickFontForPalette(palette);
  const accent = palette[1] || palette[0] || "#C4A574";

  const nextItems = items.map((i) => {
    if (i.id === cover.id) {
      return { ...i, isCover: true };
    }
    if (i.type === "image" && i.isCover && i.id !== cover.id) {
      return { ...i, isCover: false };
    }
    if (i.type === "text") {
      return {
        ...i,
        fontFamily: font,
        color: i.color && i.color !== "#FFFFFF" ? i.color : "#0C0E12",
        bg: i.isStickyNote || i.bg ? tint(accent, 0.18) : i.bg,
      };
    }
    if (i.type === "checklist" || i.type === "service") {
      return {
        ...i,
        bg: tint(accent, i.type === "service" ? 0.1 : 0.16),
        color: "#0C0E12",
      };
    }
    if (i.type === "swatch") {
      // Leave user swatches; mood sync adds/replaces via separate bricks below
      return i;
    }
    if (i.type === "frame" && (i.zone || i.serviceSlot || i.sequenceIndex)) {
      return i;
    }
    return i;
  });

  // Refresh palette bricks on the right — replace existing unlabeled/auto swatches
  const nonSwatch = nextItems.filter((i) => i.type !== "swatch");
  const keptSwatches = nextItems.filter(
    (i) =>
      i.type === "swatch" &&
      i.label &&
      !["Hero", "Mood", "Accent", "Wash", "Ink"].includes(i.label),
  );
  let z = nonSwatch.reduce((m, i) => Math.max(m, i.z), 0);
  const moodSwatches: MoodboardLayoutItem[] = palette.slice(0, 5).map(
    (color, i) => ({
      id: crypto.randomUUID(),
      type: "swatch" as const,
      x: 87,
      y: 5 + i * 8.5,
      w: 10,
      h: 7,
      z: ++z,
      color,
      label: i === 0 ? "Hero" : i === 1 ? "Accent" : color,
    }),
  );

  return {
    items: [...nonSwatch, ...keptSwatches, ...moodSwatches],
    palette,
    boardPatch: {
      palette,
      density: board.density,
      imageUrl: cover.imageUrl,
    },
  };
}

export const AUTO_LAYOUT_OPTIONS: {
  id: CollageDensity;
  label: string;
  hint: string;
}[] = [
  { id: "sparse", label: "Sparse", hint: "Hero-led, breathing room" },
  { id: "editorial", label: "Editorial", hint: "Magazine stack with light tilt" },
  { id: "scrapbook", label: "Scrapbook", hint: "Polaroid clutter + jitter" },
];
