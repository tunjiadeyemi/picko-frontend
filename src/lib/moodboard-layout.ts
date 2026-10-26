import type { MoodboardLayoutItem, MoodboardResult, MoodboardTile } from "@/lib/types";

function id() {
  return crypto.randomUUID();
}

/** Seed a freeform layout from generated moodboard tiles. */
export function layoutFromTiles(board: MoodboardResult): MoodboardLayoutItem[] {
  if (board.layout?.length) return board.layout.map((i) => ({ ...i }));

  const items: MoodboardLayoutItem[] = [];
  let z = 1;

  const images = board.tiles.filter(
    (t): t is Extract<MoodboardTile, { kind: "garment" }> => t.kind === "garment",
  );
  const swatches = board.tiles.filter(
    (t): t is Extract<MoodboardTile, { kind: "swatch" }> => t.kind === "swatch",
  );
  const texts = board.tiles.filter(
    (t): t is Extract<MoodboardTile, { kind: "tip" | "wear_with" | "occasion" | "describe" }> =>
      t.kind === "describe" ||
      t.kind === "tip" ||
      t.kind === "wear_with" ||
      t.kind === "occasion",
  );

  images.forEach((img, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    items.push({
      id: id(),
      type: "image",
      x: 6 + col * 32,
      y: 6 + row * 38,
      w: 28,
      h: 34,
      z: z++,
      imageUrl: img.imageUrl,
      label: img.label,
    });
  });

  swatches.forEach((s, i) => {
    items.push({
      id: id(),
      type: "swatch",
      x: 68,
      y: 6 + i * 14,
      w: 26,
      h: 12,
      z: z++,
      color: s.color,
      label: s.label,
    });
  });

  texts.slice(0, 6).forEach((t, i) => {
    items.push({
      id: id(),
      type: "text",
      x: 6 + (i % 3) * 30,
      y: 72 + Math.floor(i / 3) * 12,
      w: 28,
      h: 10,
      z: z++,
      label: t.label,
      text: t.body,
      bg: "rgba(243,244,247,0.92)",
    });
  });

  return items;
}
