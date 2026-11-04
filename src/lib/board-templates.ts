import type {
  MoodboardChecklistLine,
  MoodboardLayoutItem,
  ServiceCategory,
} from "@/lib/types";
import { MOODBOARD_FONTS } from "@/lib/moodboard-icons";
import {
  OUTFIT_ZONES,
  buildStoryboardTemplateAdditions,
  buildWeddingTemplateAdditions,
} from "@/lib/moodboard-presets";

const CUSTOM_KEY = "picko.boardTemplates.v1";
const MAX_CUSTOM = 24;

export type BuiltInBoardTemplateId =
  | "wedding"
  | "birthday"
  | "party"
  | "shopping"
  | "storyboard"
  | "zones";

export type BuiltInBoardTemplate = {
  id: BuiltInBoardTemplateId;
  label: string;
  description: string;
  build: (
    existing: MoodboardLayoutItem[],
    startZ: number,
  ) => MoodboardLayoutItem[];
};

export type CustomBoardTemplate = {
  id: string;
  name: string;
  createdAt: string;
  /** Sanitized layout snapshot (no huge data: URLs) */
  items: MoodboardLayoutItem[];
};

function line(text: string): MoodboardChecklistLine {
  return { id: crypto.randomUUID(), text, done: false };
}

function titleItem(
  text: string,
  label: string,
  z: number,
  fontIndex = 0,
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "text",
    x: 3,
    y: 3,
    w: 55,
    h: 8,
    z,
    text,
    label,
    color: "#0C0E12",
    fontFamily: MOODBOARD_FONTS[fontIndex]?.family || MOODBOARD_FONTS[0].family,
    isStickyNote: false,
  };
}

function guideFrame(
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "frame",
    x,
    y,
    w,
    h,
    z: 1,
    bg: "transparent",
    color: "transparent",
    label,
  };
}

function servicePin(
  label: string,
  category: ServiceCategory,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  tilt = 0,
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "service",
    x,
    y,
    w,
    h,
    z,
    label,
    serviceCategory: category,
    serviceHandle: "",
    serviceUrl: "",
    serviceNotes: "",
    bg: "#F7F6F2",
    color: "#0C0E12",
    rotate: tilt || undefined,
  };
}

function checklistCard(
  label: string,
  kind: "todo" | "goals",
  lines: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  bg: string,
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "checklist",
    listKind: kind,
    x,
    y,
    w,
    h,
    z,
    label,
    bg,
    color: "#0C0E12",
    checklistItems: lines.map(line),
  };
}

function noteCard(
  text: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "text",
    x,
    y,
    w,
    h,
    z,
    text,
    label,
    bg: "#F3F4F7",
    color: "#0C0E12",
    fontFamily: MOODBOARD_FONTS[0].family,
    isStickyNote: true,
  };
}

function hasTitle(existing: MoodboardLayoutItem[], label: string) {
  return existing.some((i) => i.type === "text" && i.label === label);
}

export function buildOutfitZonesAdditions(
  existing: MoodboardLayoutItem[],
): MoodboardLayoutItem[] {
  const used = new Set(existing.map((i) => i.zone).filter(Boolean));
  const additions: MoodboardLayoutItem[] = [];
  for (const zone of OUTFIT_ZONES) {
    if (!zone.id || used.has(zone.id)) continue;
    additions.push({
      id: crypto.randomUUID(),
      type: "frame",
      x: zone.x,
      y: zone.y,
      w: zone.w,
      h: zone.h,
      z: 1,
      bg: "transparent",
      color: "transparent",
      label: zone.label,
      zone: zone.id,
    });
  }
  return additions;
}

function buildBirthdayAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const additions: MoodboardLayoutItem[] = [];
  let z = startZ;
  if (!hasTitle(existing, "Birthday")) {
    additions.push(titleItem("Birthday plan", "Birthday", ++z, 2));
  }
  const slots: Array<{
    label: string;
    category: ServiceCategory;
    x: number;
    y: number;
  }> = [
    { label: "Cake", category: "caterer", x: 3, y: 14 },
    { label: "Venue", category: "venue", x: 27, y: 14 },
    { label: "Decor", category: "other", x: 51, y: 14 },
    { label: "Photo", category: "photographer", x: 75, y: 14 },
    { label: "Outfit", category: "dress", x: 3, y: 54 },
    { label: "Music", category: "dj", x: 27, y: 54 },
  ];
  for (const s of slots) {
    additions.push(guideFrame(s.label, s.x, s.y, 22, 36));
    additions.push(
      servicePin(
        s.label,
        s.category,
        s.x + 1.2,
        s.y + 4,
        19.6,
        30,
        ++z,
        s.label.length % 2 === 0 ? -1.1 : 1.2,
      ),
    );
  }
  if (!existing.some((i) => i.type === "checklist" && i.label === "Birthday tasks")) {
    additions.push(
      checklistCard(
        "Birthday tasks",
        "todo",
        ["Send invites", "Order cake", "Confirm guest count", "Buy candles"],
        51,
        54,
        46,
        36,
        ++z,
        "#F3F4F7",
      ),
    );
  }
  return additions;
}

function buildPartyAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const additions: MoodboardLayoutItem[] = [];
  let z = startZ;
  if (!hasTitle(existing, "Party")) {
    additions.push(titleItem("Party moodboard", "Party", ++z, 1));
  }
  const slots: Array<{
    label: string;
    category: ServiceCategory;
    x: number;
    y: number;
  }> = [
    { label: "Venue", category: "venue", x: 3, y: 14 },
    { label: "Food", category: "caterer", x: 27, y: 14 },
    { label: "Drinks", category: "other", x: 51, y: 14 },
    { label: "Playlist", category: "dj", x: 75, y: 14 },
    { label: "Decor", category: "florist", x: 3, y: 54 },
    { label: "Photo", category: "photographer", x: 27, y: 54 },
  ];
  for (const s of slots) {
    additions.push(guideFrame(s.label, s.x, s.y, 22, 36));
    additions.push(
      servicePin(
        s.label,
        s.category,
        s.x + 1.2,
        s.y + 4,
        19.6,
        30,
        ++z,
        s.label.length % 2 === 0 ? -1 : 1.3,
      ),
    );
  }
  if (!existing.some((i) => i.type === "checklist" && i.label === "Party run-of-show")) {
    additions.push(
      checklistCard(
        "Party run-of-show",
        "goals",
        ["Guest list locked", "Playlist draft", "Setup start time", "Cleanup plan"],
        51,
        54,
        46,
        36,
        ++z,
        "rgba(255,248,220,0.94)",
      ),
    );
  }
  return additions;
}

function buildShoppingAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const additions: MoodboardLayoutItem[] = [];
  let z = startZ;
  if (!hasTitle(existing, "Shopping")) {
    additions.push(titleItem("Shopping list", "Shopping", ++z, 0));
  }
  if (!existing.some((i) => i.type === "checklist" && i.label === "To buy")) {
    additions.push(
      checklistCard(
        "To buy",
        "todo",
        ["Item one", "Item two", "Item three", ""],
        4,
        16,
        42,
        50,
        ++z,
        "#F3F4F7",
      ),
    );
  }
  if (!existing.some((i) => i.type === "checklist" && i.label === "Maybe later")) {
    additions.push(
      checklistCard(
        "Maybe later",
        "goals",
        ["Wishlist…", ""],
        50,
        16,
        46,
        28,
        ++z,
        "rgba(255,248,220,0.94)",
      ),
    );
  }
  if (!existing.some((i) => i.type === "text" && i.label === "Budget")) {
    additions.push(
      noteCard("Budget: …\nNotes: …", "Budget", 50, 48, 46, 28, ++z),
    );
  }
  // Empty ref frames for product pins
  for (const [i, label] of ["Ref A", "Ref B", "Ref C"].entries()) {
    if (existing.some((it) => it.type === "frame" && it.label === label)) continue;
    additions.push(guideFrame(label, 4 + i * 31, 70, 28, 24));
  }
  return additions;
}

export const BUILT_IN_BOARD_TEMPLATES: BuiltInBoardTemplate[] = [
  {
    id: "wedding",
    label: "Wedding",
    description: "Vendor slots + service pins",
    build: buildWeddingTemplateAdditions,
  },
  {
    id: "birthday",
    label: "Birthday",
    description: "Cake, venue, decor, tasks",
    build: buildBirthdayAdditions,
  },
  {
    id: "party",
    label: "Party",
    description: "Venue, food, playlist, run-of-show",
    build: buildPartyAdditions,
  },
  {
    id: "shopping",
    label: "Shopping list",
    description: "To-buy checklist + budget note",
    build: buildShoppingAdditions,
  },
  {
    id: "storyboard",
    label: "Storyboard",
    description: "12 numbered sequence frames",
    build: buildStoryboardTemplateAdditions,
  },
  {
    id: "zones",
    label: "Outfit zones",
    description: "Top / bottom / layer / shoes / bag",
    build: (existing) => buildOutfitZonesAdditions(existing),
  },
];

/** Drop huge inline images so localStorage stays usable. */
export function sanitizeItemsForTemplate(
  items: MoodboardLayoutItem[],
): MoodboardLayoutItem[] {
  return items
    .map((i) => {
      const imageUrl =
        i.imageUrl && !i.imageUrl.startsWith("data:") ? i.imageUrl : undefined;
      const originalImageUrl =
        i.originalImageUrl && !i.originalImageUrl.startsWith("data:")
          ? i.originalImageUrl
          : undefined;
      return {
        ...i,
        imageUrl,
        originalImageUrl,
      };
    })
    .filter((i) => !(i.type === "image" && !i.imageUrl));
}

/** Fresh ids so applying a template never clashes with live items. */
export function rekeyTemplateItems(
  items: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  let z = startZ;
  const idMap = new Map<string, string>();
  for (const i of items) {
    idMap.set(i.id, crypto.randomUUID());
  }
  return items.map((i) => {
    const id = idMap.get(i.id) || crypto.randomUUID();
    const linkedToId = i.linkedToId ? idMap.get(i.linkedToId) : undefined;
    return {
      ...i,
      id,
      linkedToId,
      z: i.type === "frame" ? Math.min(i.z, 3) : ++z,
      checklistItems: i.checklistItems?.map((line) => ({
        ...line,
        id: crypto.randomUUID(),
      })),
    };
  });
}

export function loadCustomBoardTemplates(): CustomBoardTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomBoardTemplate[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.name === "string" &&
        Array.isArray(t.items),
    );
  } catch {
    return [];
  }
}

export function saveCustomBoardTemplates(list: CustomBoardTemplate[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(list.slice(0, MAX_CUSTOM)));
}

export function createCustomBoardTemplate(
  name: string,
  items: MoodboardLayoutItem[],
): CustomBoardTemplate {
  return {
    id: crypto.randomUUID(),
    name: name.trim().slice(0, 48) || "My template",
    createdAt: new Date().toISOString(),
    items: sanitizeItemsForTemplate(items),
  };
}
