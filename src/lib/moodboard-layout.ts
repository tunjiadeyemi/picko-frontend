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

/** Editorial collage slots — hero first, supporting shots overlap. */
const IMAGE_SLOTS: Record<number, Slot[]> = {
  1: [{ x: 6, y: 5, w: 54, h: 72, z: 4 }],
  2: [
    { x: 3, y: 4, w: 50, h: 64, z: 4 },
    { x: 48, y: 16, w: 44, h: 58, z: 7, rotate: -2.2 },
  ],
  3: [
    { x: 2, y: 3, w: 48, h: 58, z: 4 },
    { x: 48, y: 6, w: 42, h: 42, z: 6, rotate: 1.8 },
    { x: 30, y: 46, w: 44, h: 46, z: 9, rotate: -2.6 },
  ],
  4: [
    { x: 2, y: 2, w: 44, h: 50, z: 4 },
    { x: 42, y: 5, w: 38, h: 38, z: 6, rotate: 2 },
    { x: 6, y: 48, w: 36, h: 42, z: 7, rotate: -1.8 },
    { x: 48, y: 44, w: 40, h: 46, z: 8, rotate: 1.2 },
  ],
  5: [
    { x: 2, y: 2, w: 40, h: 46, z: 4 },
    { x: 40, y: 3, w: 34, h: 34, z: 5, rotate: 1.5 },
    { x: 68, y: 18, w: 28, h: 32, z: 6, rotate: -2 },
    { x: 4, y: 46, w: 34, h: 40, z: 7, rotate: -1.2 },
    { x: 42, y: 48, w: 38, h: 42, z: 9, rotate: 2.4 },
  ],
  6: [
    { x: 2, y: 2, w: 36, h: 40, z: 4 },
    { x: 36, y: 4, w: 32, h: 34, z: 5, rotate: 1.6 },
    { x: 66, y: 8, w: 28, h: 30, z: 6, rotate: -2.2 },
    { x: 4, y: 42, w: 30, h: 36, z: 7, rotate: -1 },
    { x: 34, y: 44, w: 34, h: 38, z: 8, rotate: 2 },
    { x: 66, y: 46, w: 28, h: 34, z: 9, rotate: -1.5 },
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
  if (board.layout?.length) return board.layout.map((i) => ({ ...i }));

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
  const hero = board.palette[0] ?? "#E6E8ED";
  const accent = board.palette[1] ?? "#C4A574";

  // Soft color wash behind the collage (not a card — atmosphere)
  items.push({
    id: id(),
    type: "frame",
    x: 0,
    y: 0,
    w: 100,
    h: 100,
    z: z++,
    bg: `color-mix(in srgb, ${hero} 18%, #e9ebf0)`,
  });

  // Accent panel strip for single / sparse boards
  if (density === "sparse" && swatches[0]) {
    items.push({
      id: id(),
      type: "frame",
      x: 64,
      y: 0,
      w: 36,
      h: 100,
      z: z++,
      bg: `color-mix(in srgb, ${hero} 55%, #f3f4f7)`,
    });
  }

  images.forEach((img, i) => {
    const slot = slots[i] ?? {
      x: 8 + (i % 3) * 28,
      y: 8 + Math.floor(i / 3) * 36,
      w: 26,
      h: 32,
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

  // Compact swatch chips — not a tall column of giant blocks
  const chipW = density === "sparse" ? 14 : 11;
  const chipH = density === "sparse" ? 10 : 8;
  swatches.slice(0, 5).forEach((s, i) => {
    const alongBottom = density !== "sparse";
    items.push({
      id: id(),
      type: "swatch",
      x: alongBottom ? 4 + i * (chipW + 1.5) : 70,
      y: alongBottom ? 92 : 8 + i * (chipH + 2),
      w: chipW,
      h: chipH,
      z: z++,
      color: s.color,
      label: i === 0 ? "Hero" : undefined,
      rotate: density === "scrapbook" ? (i % 2 === 0 ? -3 : 2.5) : undefined,
    });
  });

  // Title / pull-quote
  const titleText = shortLabel(board.title, 48) || "Moodboard";
  items.push({
    id: id(),
    type: "text",
    x: density === "sparse" ? 68 : images.length === 1 ? 58 : 4,
    y: density === "sparse" ? 8 : images.length >= 3 ? 2 : 68,
    w: density === "sparse" ? 28 : images.length >= 3 ? 44 : 40,
    h: density === "sparse" ? 16 : 12,
    z: 20,
    label: board.aesthetic !== "auto" ? board.aesthetic : "Look",
    text: titleText,
    bg: "rgba(243,244,247,0.88)",
    fontFamily: displayFont,
    color: "#0C0E12",
    rotate: density === "scrapbook" ? -1.5 : undefined,
  });

  // Sticky-style notes from tips / wear-with (skip the long describe dump)
  const notes = texts
    .filter((t) => t.kind !== "describe")
    .slice(0, density === "scrapbook" ? 4 : 3);

  const noteSlots: Slot[] =
    density === "sparse"
      ? [
          { x: 68, y: 28, w: 28, h: 18 },
          { x: 68, y: 50, w: 28, h: 16 },
          { x: 68, y: 70, w: 28, h: 16 },
        ]
      : [
          { x: 72, y: 52, w: 24, h: 16, rotate: 2.5 },
          { x: 2, y: 78, w: 26, h: 14, rotate: -2 },
          { x: 58, y: 78, w: 28, h: 14, rotate: 1.2 },
          { x: 74, y: 28, w: 22, h: 14, rotate: -3 },
        ];

  const noteColors = [
    "rgba(255,248,220,0.94)",
    "rgba(243,244,247,0.94)",
    `color-mix(in srgb, ${accent} 22%, #fff)`,
    "rgba(255,255,255,0.92)",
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
      z: 18 + i,
      label: t.label,
      text: shortLabel(t.body, 90) || t.body,
      bg: noteColors[i % noteColors.length],
      fontFamily: displayFont,
      isStickyNote: true,
      rotate: slot.rotate,
    });
  });

  // A couple stamps so multi-post boards feel collected, not catalogued
  if (images.length >= 2) {
    const stamps =
      density === "scrapbook"
        ? [MOODBOARD_EMOJIS[0], MOODBOARD_EMOJIS[15], MOODBOARD_EMOJIS[7]]
        : [MOODBOARD_EMOJIS[0], MOODBOARD_EMOJIS[15]];
    stamps.forEach((emoji, i) => {
      items.push({
        id: id(),
        type: "icon",
        x: 86 - i * 8,
        y: 3 + i * 7,
        w: 8,
        h: 7,
        z: 22 + i,
        icon: emoji,
        rotate: i % 2 === 0 ? -8 : 6,
      });
    });
  }

  return items;
}
