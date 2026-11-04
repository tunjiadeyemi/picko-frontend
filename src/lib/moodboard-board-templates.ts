import type {
  MoodboardChecklistLine,
  MoodboardLayoutItem,
  ServiceCategory,
} from "@/lib/types";
import { MOODBOARD_FONTS } from "@/lib/moodboard-icons";
import {
  OUTFIT_ZONES,
  WEDDING_SERVICE_SLOTS,
  buildStoryboardTemplateAdditions,
  buildWeddingTemplateAdditions,
  serviceCategoryLabel,
} from "@/lib/moodboard-presets";

export type BoardTemplateMeta = {
  id: string;
  label: string;
  description: string;
  builtin: boolean;
};

export type CustomBoardTemplate = {
  id: string;
  label: string;
  description: string;
  createdAt: string;
  items: MoodboardLayoutItem[];
};

const STORAGE_KEY = "picko.boardTemplates.v1";
const MAX_CUSTOM = 24;

type ServiceKitSlot = {
  category: ServiceCategory;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

function newLine(text: string): MoodboardChecklistLine {
  return { id: crypto.randomUUID(), text, done: false };
}

function titleItem(
  text: string,
  label: string,
  z: number,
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
    fontFamily: MOODBOARD_FONTS[2]?.family || MOODBOARD_FONTS[0].family,
    isStickyNote: false,
  };
}

function checklistItem(
  label: string,
  lines: string[],
  pos: { x: number; y: number; w: number; h: number },
  z: number,
  kind: "todo" | "goals" = "todo",
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "checklist",
    listKind: kind,
    x: pos.x,
    y: pos.y,
    w: pos.w,
    h: pos.h,
    z,
    label,
    bg: kind === "goals" ? "rgba(255,248,220,0.94)" : "#F3F4F7",
    color: "#0C0E12",
    checklistItems: [
      ...lines.map(newLine),
      newLine(""),
    ],
    rotate: kind === "goals" ? 1.2 : -1.5,
  };
}

function noteItem(
  text: string,
  pos: { x: number; y: number; w: number; h: number },
  z: number,
): MoodboardLayoutItem {
  return {
    id: crypto.randomUUID(),
    type: "text",
    x: pos.x,
    y: pos.y,
    w: pos.w,
    h: pos.h,
    z,
    label: "Note",
    text,
    bg: "#F3F4F7",
    color: "#0C0E12",
    fontFamily: MOODBOARD_FONTS[0].family,
    isStickyNote: true,
    rotate: -2,
  };
}

/** Generic vendor/event grid — same shape as wedding, custom labels. */
function buildServiceKitAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
  opts: {
    title: string;
    titleLabel: string;
    slots: ServiceKitSlot[];
    skipIfTitle?: string;
  },
): MoodboardLayoutItem[] {
  const used = new Set(
    existing
      .filter((i) => i.type === "service" || i.serviceSlot)
      .map((i) => i.serviceSlot || i.serviceCategory)
      .filter(Boolean),
  );
  const additions: MoodboardLayoutItem[] = [];
  let z = startZ;

  if (
    !existing.some(
      (i) => i.type === "text" && i.label === (opts.skipIfTitle || opts.titleLabel),
    )
  ) {
    additions.push(titleItem(opts.title, opts.titleLabel, ++z));
  }

  for (const slot of opts.slots) {
    const already = existing.some(
      (i) =>
        i.type === "service" &&
        i.serviceCategory === slot.category &&
        i.label === slot.label,
    );
    if (already || (opts.titleLabel === "Wedding" && used.has(slot.category))) {
      continue;
    }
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
      serviceSlot: slot.category,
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
      serviceCategory: slot.category,
      serviceSlot: slot.category,
      serviceHandle: "",
      serviceUrl: "",
      serviceNotes: "",
      bg: "#F7F6F2",
      color: "#0C0E12",
      rotate: slot.label.charCodeAt(0) % 2 === 0 ? -1.2 : 1.1,
    });
  }

  return additions;
}

const BIRTHDAY_SLOTS: ServiceKitSlot[] = [
  { category: "venue", label: "Venue", x: 3, y: 14, w: 22, h: 36 },
  { category: "caterer", label: "Cake", x: 27, y: 14, w: 22, h: 36 },
  { category: "other", label: "Decor", x: 51, y: 14, w: 22, h: 36 },
  { category: "dj", label: "Playlist", x: 75, y: 14, w: 22, h: 36 },
  { category: "photographer", label: "Photo", x: 3, y: 54, w: 22, h: 36 },
  { category: "other", label: "Favors", x: 27, y: 54, w: 22, h: 36 },
  { category: "planner", label: "Guest list", x: 51, y: 54, w: 22, h: 36 },
  { category: "dress", label: "Outfit", x: 75, y: 54, w: 22, h: 36 },
];

const PARTY_SLOTS: ServiceKitSlot[] = [
  { category: "venue", label: "Venue", x: 3, y: 14, w: 22, h: 36 },
  { category: "caterer", label: "Food", x: 27, y: 14, w: 22, h: 36 },
  { category: "dj", label: "Music", x: 51, y: 14, w: 22, h: 36 },
  { category: "other", label: "Drinks", x: 75, y: 14, w: 22, h: 36 },
  { category: "photographer", label: "Photo", x: 3, y: 54, w: 22, h: 36 },
  { category: "other", label: "Decor", x: 27, y: 54, w: 22, h: 36 },
  { category: "planner", label: "Host notes", x: 51, y: 54, w: 22, h: 36 },
  { category: "dress", label: "Dress code", x: 75, y: 54, w: 22, h: 36 },
];

function buildBirthdayAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const additions = buildServiceKitAdditions(existing, startZ, {
    title: "Birthday plan",
    titleLabel: "Birthday",
    slots: BIRTHDAY_SLOTS,
  });
  let z = startZ + additions.length + 1;
  if (!existing.some((i) => i.type === "checklist" && i.label === "Birthday tasks")) {
    additions.push(
      checklistItem(
        "Birthday tasks",
        ["Send invites", "Order cake", "Confirm venue", "Playlist ready"],
        { x: 3, y: 78, w: 40, h: 18 },
        ++z,
      ),
    );
  }
  return additions;
}

function buildPartyAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const additions = buildServiceKitAdditions(existing, startZ, {
    title: "Party board",
    titleLabel: "Party",
    slots: PARTY_SLOTS,
  });
  let z = startZ + additions.length + 1;
  if (!existing.some((i) => i.type === "checklist" && i.label === "Party run-of-show")) {
    additions.push(
      checklistItem(
        "Party run-of-show",
        ["Doors", "Welcome drinks", "Main set", "Late bites"],
        { x: 3, y: 78, w: 42, h: 18 },
        ++z,
        "goals",
      ),
    );
  }
  return additions;
}

function buildShoppingAdditions(
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  if (existing.some((i) => i.type === "checklist" && i.label === "Shopping list")) {
    return [];
  }
  let z = startZ;
  return [
    titleItem("Shopping list", "Shopping", ++z),
    checklistItem(
      "Shopping list",
      ["Must-have", "Nice-to-have", "Budget check"],
      { x: 8, y: 16, w: 42, h: 42 },
      ++z,
    ),
    noteItem("Budget / stores…", { x: 54, y: 16, w: 36, h: 22 }, ++z),
    {
      id: crypto.randomUUID(),
      type: "frame",
      x: 54,
      y: 42,
      w: 36,
      h: 36,
      z: 1,
      bg: "transparent",
      color: "transparent",
      label: "Refs",
    },
  ];
}

function buildZonesAdditions(
  existing: MoodboardLayoutItem[],
  _startZ: number,
): MoodboardLayoutItem[] {
  const have = new Set(existing.map((i) => i.zone).filter(Boolean));
  const additions: MoodboardLayoutItem[] = [];
  for (const zone of OUTFIT_ZONES) {
    if (!zone.id || have.has(zone.id)) continue;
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

/** Built-in board kits (not aesthetic Style presets). */
export const BUILTIN_BOARD_TEMPLATES: BoardTemplateMeta[] = [
  {
    id: "wedding",
    label: "Wedding",
    description: "Vendor slots + empty service pins",
    builtin: true,
  },
  {
    id: "birthday",
    label: "Birthday",
    description: "Party vendors + task checklist",
    builtin: true,
  },
  {
    id: "party",
    label: "Party",
    description: "Host grid + run-of-show",
    builtin: true,
  },
  {
    id: "shopping",
    label: "Shopping list",
    description: "Checklist + notes + ref frame",
    builtin: true,
  },
  {
    id: "storyboard",
    label: "Storyboard",
    description: "12 numbered sequence frames",
    builtin: true,
  },
  {
    id: "zones",
    label: "Outfit zones",
    description: "Top / bottom / layer / shoes / bag guides",
    builtin: true,
  },
];

export function loadCustomBoardTemplates(): CustomBoardTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomBoardTemplate[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.label === "string" &&
        Array.isArray(t.items),
    );
  } catch {
    return [];
  }
}

function writeCustom(templates: CustomBoardTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates.slice(0, MAX_CUSTOM)));
}

export function listBoardTemplates(): BoardTemplateMeta[] {
  const custom = loadCustomBoardTemplates().map((t) => ({
    id: t.id,
    label: t.label,
    description: t.description || "Your saved board kit",
    builtin: false,
  }));
  return [...BUILTIN_BOARD_TEMPLATES, ...custom];
}

/** Remap ids so applying a saved kit never collides with the live board. */
export function remapTemplateItems(
  source: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  const idMap = new Map<string, string>();
  for (const item of source) {
    idMap.set(item.id, crypto.randomUUID());
  }
  let z = startZ;
  return source.map((item) => {
    const nextId = idMap.get(item.id) || crypto.randomUUID();
    const linked = item.linkedToId ? idMap.get(item.linkedToId) : undefined;
    const checklistItems = item.checklistItems?.map((line) => ({
      ...line,
      id: crypto.randomUUID(),
    }));
    z += 1;
    return {
      ...item,
      id: nextId,
      linkedToId: linked,
      checklistItems,
      z: item.type === "frame" && (item.zone || item.serviceSlot || item.sequenceIndex)
        ? Math.min(item.z, 3)
        : z,
    };
  });
}

export function saveCustomBoardTemplate(
  label: string,
  items: MoodboardLayoutItem[],
): CustomBoardTemplate {
  const name = label.trim().slice(0, 48) || "My template";
  const template: CustomBoardTemplate = {
    id: `custom-${crypto.randomUUID()}`,
    label: name,
    description: "Your saved board kit",
    createdAt: new Date().toISOString(),
    items: structuredClone(items),
  };
  const next = [template, ...loadCustomBoardTemplates().filter((t) => t.label !== name)];
  writeCustom(next);
  return template;
}

export function deleteCustomBoardTemplate(id: string) {
  writeCustom(loadCustomBoardTemplates().filter((t) => t.id !== id));
}

export function buildBoardTemplateAdditions(
  templateId: string,
  existing: MoodboardLayoutItem[],
  startZ: number,
): MoodboardLayoutItem[] {
  switch (templateId) {
    case "wedding":
      return buildWeddingTemplateAdditions(existing, startZ);
    case "birthday":
      return buildBirthdayAdditions(existing, startZ);
    case "party":
      return buildPartyAdditions(existing, startZ);
    case "shopping":
      return buildShoppingAdditions(existing, startZ);
    case "storyboard":
      return buildStoryboardTemplateAdditions(existing, startZ);
    case "zones":
      return buildZonesAdditions(existing, startZ);
    default: {
      const custom = loadCustomBoardTemplates().find((t) => t.id === templateId);
      if (!custom?.items.length) return [];
      return remapTemplateItems(custom.items, startZ);
    }
  }
}

export function boardTemplateHint(id: string): string {
  const meta = listBoardTemplates().find((t) => t.id === id);
  return meta?.description || serviceCategoryLabel();
}
