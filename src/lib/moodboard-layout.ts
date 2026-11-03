import { MOODBOARD_EMOJIS, MOODBOARD_FONTS } from "@/lib/moodboard-icons";
import type {
  CollageDensity,
  MoodboardLayoutItem,
  MoodboardResult,
  MoodboardTile,
} from "@/lib/types";

function id() {
  return crypto.randomUUID();
}

type Slot = {
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  rotate?: number;
};

/** Compact editorial slots — small enough to rearrange without endless resize. */
const IMAGE_SLOTS: Record<number, Slot[]> = {
  1: [{ x: 10, y: 8, w: 32, h: 42, z: 4 }],
  2: [
    { x: 8, y: 8, w: 28, h: 36, z: 4 },
    { x: 40, y: 14, w: 26, h: 34, z: 7, rotate: -2.2 },
  ],
  3: [
    { x: 6, y: 6, w: 26, h: 34, z: 4 },
    { x: 36, y: 8, w: 24, h: 28, z: 6, rotate: 1.8 },
    { x: 24, y: 38, w: 26, h: 32, z: 9, rotate: -2.6 },
  ],
  4: [
    { x: 5, y: 5, w: 24, h: 30, z: 4 },
    { x: 32, y: 6, w: 22, h: 26, z: 6, rotate: 2 },
    { x: 8, y: 40, w: 22, h: 28, z: 7, rotate: -1.8 },
    { x: 36, y: 38, w: 24, h: 30, z: 8, rotate: 1.2 },
  ],
  5: [
    { x: 4, y: 4, w: 22, h: 28, z: 4 },
    { x: 28, y: 5, w: 20, h: 24, z: 5, rotate: 1.5 },
    { x: 52, y: 10, w: 18, h: 22, z: 6, rotate: -2 },
    { x: 6, y: 38, w: 20, h: 26, z: 7, rotate: -1.2 },
    { x: 32, y: 40, w: 22, h: 28, z: 9, rotate: 2.4 },
  ],
  6: [
    { x: 4, y: 4, w: 20, h: 26, z: 4 },
    { x: 26, y: 5, w: 18, h: 22, z: 5, rotate: 1.6 },
    { x: 48, y: 6, w: 18, h: 22, z: 6, rotate: -2.2 },
    { x: 6, y: 36, w: 18, h: 24, z: 7, rotate: -1 },
    { x: 28, y: 38, w: 20, h: 26, z: 8, rotate: 2 },
    { x: 52, y: 40, w: 18, h: 24, z: 9, rotate: -1.5 },
  ],
};

const SCRAPBOOK_JITTER = [1.8, -2.4, 2.2, -1.6, 2.8, -2];

function resolveDensity(board: MoodboardResult, imageCount: number): CollageDensity {
  if (board.density) return board.density;
  if (imageCount >= 4) return "scrapbook";
  if (imageCount >= 2) return "editorial";
  return "sparse";
}

function shortLabel(label: string | undefined, max = 42): string | undefined {
  if (!label) return undefined;
  const oneLine = label.split(/\n/)[0]?.trim() || label.trim();
  if (oneLine.length <= max) return oneLine;
  return `${oneLine.slice(0, max - 1).trimEnd()}…`;
}

function fontForAesthetic(aesthetic: string): string {
  if (aesthetic === "glam" || aesthetic === "evening") {
    return MOODBOARD_FONTS[1]?.family || MOODBOARD_FONTS[0].family;
  }
  if (aesthetic === "romantic") {
    return MOODBOARD_FONTS[2]?.family || MOODBOARD_FONTS[0].family;
  }
  return MOODBOARD_FONTS[0].family;
}

/** Seed a freeform layout from generated moodboard tiles. */
export function layoutFromTiles(board: MoodboardResult): MoodboardLayoutItem[] {
  if (board.layout?.length) {
    // Drop legacy full-bleed wash frames (they stole clicks as a huge blue box).
    return board.layout
      .filter((i) => !isDecorativeItem(i))
      .map((i) => ({ ...i }));
  }

  const items: MoodboardLayoutItem[] = [];
  let z = 1;

  const images = board.tiles.filter(
    (t): t is Extract<MoodboardTile, { kind: "garment" }> =>
      t.kind === "garment",
  );
  const swatches = board.tiles.filter(
    (t): t is Extract<MoodboardTile, { kind: "swatch" }> => t.kind === "swatch",
  );
  const texts = board.tiles.filter(
    (
      t,
    ): t is Extract<
      MoodboardTile,
      { kind: "tip" | "wear_with" | "occasion" | "describe" }
    > =>
      t.kind === "describe" ||
      t.kind === "tip" ||
      t.kind === "wear_with" ||
      t.kind === "occasion",
  );

  const n = Math.min(Math.max(images.length, 1), 6);
  const density = resolveDensity(board, images.length);
  const slots = IMAGE_SLOTS[n] ?? IMAGE_SLOTS[3]!;
  const displayFont = fontForAesthetic(board.aesthetic);
  const accent = board.palette[1] ?? "#C4A574";

  // Board wash lives on the canvas CSS — not a selectable full-bleed frame.

  images.forEach((img, i) => {
    const slot = slots[i] ?? {
      x: 8 + (i % 3) * 22,
      y: 8 + Math.floor(i / 3) * 28,
      w: 20,
      h: 26,
      z: 5 + i,
    };
    const rotate =
      density === "scrapbook"
        ? (slot.rotate ?? 0) + (SCRAPBOOK_JITTER[i % SCRAPBOOK_JITTER.length] ?? 0)
        : density === "editorial"
          ? slot.rotate
          : undefined;

    items.push({
      id: id(),
      type: "image",
      x: slot.x,
      y: slot.y,
      w: slot.w,
      h: slot.h,
      z: slot.z ?? z++,
      imageUrl: img.imageUrl,
      label: shortLabel(img.label),
      rotate,
      isCover: i === 0,
    });
  });

  // Palette: single far-right column so notes/title never sit on top of bricks
  const chipW = 10;
  const chipH = 7;
  const swatchX = 87;
  const palette = swatches.slice(0, 5);
  palette.forEach((s, i) => {
    items.push({
      id: id(),
      type: "swatch",
      x: swatchX,
      y: 5 + i * (chipH + 1.5),
      w: chipW,
      h: chipH,
      z: 16 + i,
      color: s.color,
      label: i === 0 ? "Hero" : undefined,
      rotate: density === "scrapbook" ? (i % 2 === 0 ? -3 : 2.5) : undefined,
    });
  });

  const titleText = shortLabel(board.title, 48) || "Moodboard";
  // Title sits over/near the collage — clear of the palette strip
  items.push({
    id: id(),
    type: "text",
    x: density === "sparse" ? 58 : 4,
    y: density === "sparse" ? 6 : 2,
    w: density === "sparse" ? 26 : 34,
    h: 10,
    z: 14,
    label: board.aesthetic !== "auto" ? board.aesthetic : "Look",
    text: titleText,
    bg: "rgba(243,244,247,0.88)",
    fontFamily: displayFont,
    color: "#0C0E12",
    rotate: density === "scrapbook" ? -1.5 : undefined,
  });

  const notes = texts
    .filter((t) => t.kind !== "describe")
    .slice(0, density === "scrapbook" ? 3 : 2);

  // Notes live in the lower band / left — never the palette column (x ≥ 87)
  const noteSlots: Slot[] =
    density === "sparse"
      ? [
          { x: 58, y: 48, w: 26, h: 14 },
          { x: 58, y: 66, w: 26, h: 14 },
        ]
      : [
          { x: 4, y: 68, w: 28, h: 14, rotate: -1.5 },
          { x: 36, y: 72, w: 28, h: 14, rotate: 1.8 },
          { x: 58, y: 52, w: 26, h: 14, rotate: 2.2 },
        ];

  const noteColors = [
    "rgba(255,248,220,0.94)",
    "rgba(243,244,247,0.94)",
    `color-mix(in srgb, ${accent} 22%, #fff)`,
  ];

  notes.forEach((t, i) => {
    const slot = noteSlots[i] ?? noteSlots[noteSlots.length - 1]!;
    items.push({
      id: id(),
      type: "text",
      x: slot.x,
      y: slot.y,
      w: slot.w,
      h: slot.h,
      z: 12 + i,
      label: t.label,
      text: shortLabel(t.body, 90) || t.body,
      bg: noteColors[i % noteColors.length],
      fontFamily: displayFont,
      isStickyNote: true,
      rotate: slot.rotate,
    });
  });

  if (images.length >= 2) {
    const stamps = [MOODBOARD_EMOJIS[0], MOODBOARD_EMOJIS[15]];
    stamps.forEach((emoji, i) => {
      items.push({
        id: id(),
        type: "icon",
        x: 4 + i * 7,
        y: 88 - i * 2,
        w: 6,
        h: 6,
        z: 22 + i,
        icon: emoji,
        rotate: i % 2 === 0 ? -8 : 6,
      });
    });
  }

  return items;
}

/** Full-bleed wash frames from older seeds — treat as locked décor. */
export function isDecorativeItem(item: MoodboardLayoutItem): boolean {
  // Reference pins stay clickable (select) even when locked
  if (item.isReference) return false;
  if (item.locked) return true;
  if (item.type !== "frame" || item.zone || item.serviceSlot) return false;
  return item.w >= 90 && item.h >= 90;
}

/** Can't drag / resize — locked décor or sacred reference. */
export function isImmobileItem(item: MoodboardLayoutItem): boolean {
  return Boolean(item.isReference || item.locked || isDecorativeItem(item));
}
