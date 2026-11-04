"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  Check,
  CheckSquare,
  Clapperboard,
  Copy,
  CopyPlus,
  Crop,
  Download,
  ExternalLink,
  Eye,
  FlipHorizontal2,
  GripVertical,
  HeartHandshake,
  ImageDown,
  ImagePlus,
  Layers2,
  LayoutGrid,
  Link2,
  Film,
  ListChecks,
  ListTodo,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pipette,
  Plus,
  Presentation,
  RotateCw,
  Share2,
  Square,
  StickyNote,
  Trash2,
  Redo2,
  Type,
  Undo2,
  Unlock,
  Wand2,
} from "lucide-react";
import { toPng } from "html-to-image";
import { AnimatePresence, motion } from "framer-motion";
import { api, getToken, mediaDisplayUrl } from "@/lib/api";
import { ClientFeedbackPanel } from "@/components/ClientFeedbackPanel";
import { PricingModal } from "@/components/PricingModal";
import {
  downloadBlob,
  exportMoodboardMotion,
} from "@/lib/moodboard-motion";
import {
  EXTRA_COLORS,
  MOODBOARD_EMOJIS,
  MOODBOARD_FONTS,
} from "@/lib/moodboard-icons";
import { extractPaletteFromImageUrl } from "@/lib/extract-palette";
import {
  isDecorativeItem,
  isImmobileItem,
  layoutFromTiles,
} from "@/lib/moodboard-layout";
import {
  AESTHETIC_PRESETS,
  SERVICE_CATEGORIES,
  applyAestheticPreset,
  serviceCategoryLabel,
} from "@/lib/moodboard-presets";
import {
  BUILTIN_BOARD_TEMPLATES,
  buildBoardTemplateAdditions,
  deleteCustomBoardTemplate,
  loadCustomBoardTemplates,
  saveCustomBoardTemplate,
  type BoardTemplateMeta,
} from "@/lib/moodboard-board-templates";
import {
  AUTO_LAYOUT_OPTIONS,
  applyAutoLayout,
  autoFillEmptySlots,
  fillSlotFromImage,
  listFillTargets,
  syncMoodFromImage,
} from "@/lib/moodboard-compose";
import { useIsMobile } from "@/hooks/useIsMobile";
import {
  useMoodboardHistory,
  type HistoryMode,
} from "@/hooks/useMoodboardHistory";
import type {
  CollageDensity,
  MoodboardChecklistLine,
  MoodboardLayoutItem,
  MoodboardResult,
  ResolveResult,
  SavedMoodboard,
  ServiceCategory,
  ShopMatch,
} from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CropImageDialog,
  type CropRect,
} from "@/components/CropImageDialog";
type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

function ToolSep() {
  return (
    <span
      aria-hidden
      className="mx-0.5 hidden h-6 w-px shrink-0 bg-foreground/15 sm:block"
    />
  );
}

function ToolLabel({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
      {children}
    </span>
  );
}

/** Top strip — drag anywhere to move; click (no drag) focuses the title. */
function CardDragBar({
  label,
  onMoveStart,
  onLabelChange,
}: {
  label: string;
  onMoveStart: (e: ReactPointerEvent) => void;
  onLabelChange?: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const gestureRef = useRef<{
    x: number;
    y: number;
    moved: boolean;
    wantFocus: boolean;
  } | null>(null);

  return (
    <div
      role="presentation"
      title="Drag to move"
      className="relative z-30 flex shrink-0 cursor-grab touch-none items-center gap-1 border-b border-foreground/10 px-2.5 py-2.5 active:cursor-grabbing md:px-2 md:py-1.5"
      onPointerDown={(e) => {
        const wantFocus = !!(e.target as HTMLElement).closest("input");
        gestureRef.current = {
          x: e.clientX,
          y: e.clientY,
          moved: false,
          wantFocus,
        };
        e.stopPropagation();
        e.preventDefault();
        const onMove = (ev: PointerEvent) => {
          const g = gestureRef.current;
          if (!g || g.moved) return;
          if (Math.hypot(ev.clientX - g.x, ev.clientY - g.y) > 4) {
            g.moved = true;
          }
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          const g = gestureRef.current;
          gestureRef.current = null;
          if (g && !g.moved && g.wantFocus) {
            inputRef.current?.focus();
            inputRef.current?.select();
          }
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        onMoveStart(e);
      }}
    >
      <GripVertical className="pointer-events-none size-4 shrink-0 text-foreground/35 md:size-3.5" />
      {onLabelChange ? (
        <input
          ref={inputRef}
          className="min-w-0 flex-1 cursor-text bg-transparent text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase outline-none placeholder:text-foreground/30 md:text-[0.6rem]"
          value={label}
          placeholder="Title…"
          aria-label="Note title"
          onChange={(e) => onLabelChange(e.target.value)}
        />
      ) : (
        <span className="pointer-events-none min-w-0 truncate text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </span>
      )}
    </div>
  );
}

function stopEditZonePointer(
  ev: ReactPointerEvent,
  onSelect: () => void,
) {
  ev.stopPropagation();
  onSelect();
}

/** Map any degrees into -180…180 for the rotate slider. */
function normalizeRotateDeg(deg: number) {
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

type DragMode = {
  kind: "move" | "resize";
  id: string;
  edge?: Edge;
  startX: number;
  startY: number;
  orig: MoodboardLayoutItem;
  el: HTMLElement;
  liveX: number;
  liveY: number;
  liveW: number;
  liveH: number;
  raf: number;
  /** Layout before this gesture (for undo) */
  historyBase: MoodboardLayoutItem[];
};

const MIN_W = 4;
const MIN_H = 3;
const NAV_OFFSET = 56; // top-14
const EMOJI_W = 10;
const EMOJI_H = 8;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.1;

function clampZoom(z: number) {
  return Math.round(clamp(z, ZOOM_MIN, ZOOM_MAX) * 10) / 10;
}

/** Invisible grab strips along each edge / corner (no visible chrome). */
function edgeHitZones(mobile: boolean): { edge: Edge; className: string }[] {
  // Mobile: larger corners only — mid-edge strips cause accidental resize vs move.
  if (mobile) {
    return [
      { edge: "nw", className: "left-0 top-0 size-5 cursor-nwse-resize" },
      { edge: "ne", className: "right-0 top-0 size-5 cursor-nesw-resize" },
      { edge: "sw", className: "bottom-0 left-0 size-5 cursor-nesw-resize" },
      { edge: "se", className: "bottom-0 right-0 size-5 cursor-nwse-resize" },
    ];
  }
  return [
    {
      edge: "n",
      className: "left-[8%] right-[8%] top-0 h-3 cursor-ns-resize",
    },
    {
      edge: "s",
      className: "left-[8%] right-[8%] bottom-0 h-3 cursor-ns-resize",
    },
    {
      edge: "e",
      className: "top-[8%] bottom-[8%] right-0 w-3 cursor-ew-resize",
    },
    {
      edge: "w",
      className: "top-[8%] bottom-[8%] left-0 w-3 cursor-ew-resize",
    },
    {
      edge: "nw",
      className: "left-0 top-0 size-3 cursor-nwse-resize",
    },
    {
      edge: "ne",
      className: "right-0 top-0 size-3 cursor-nesw-resize",
    },
    {
      edge: "sw",
      className: "bottom-0 left-0 size-3 cursor-nesw-resize",
    },
    {
      edge: "se",
      className: "bottom-0 right-0 size-3 cursor-nwse-resize",
    },
  ];
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function hitEdge(
  localX: number,
  localY: number,
  widthPx: number,
  heightPx: number,
): Edge | null {
  // Scale with item size so long sides stay easy to grab
  const band = clamp(Math.min(widthPx, heightPx) * 0.12, 12, 36);
  const corner = clamp(band * 0.75, 10, 22);

  const nearL = localX <= band;
  const nearR = localX >= widthPx - band;
  const nearT = localY <= band;
  const nearB = localY >= heightPx - band;
  const midX = localX > corner && localX < widthPx - corner;
  const midY = localY > corner && localY < heightPx - corner;

  // Prefer full side-lines first (away from vertices)
  if (nearT && midX) return "n";
  if (nearB && midX) return "s";
  if (nearL && midY) return "w";
  if (nearR && midY) return "e";

  if (nearT && nearL) return "nw";
  if (nearT && nearR) return "ne";
  if (nearB && nearL) return "sw";
  if (nearB && nearR) return "se";
  if (nearT) return "n";
  if (nearB) return "s";
  if (nearL) return "w";
  if (nearR) return "e";
  return null;
}

function cursorForEdge(edge: Edge | null): string {
  switch (edge) {
    case "n":
    case "s":
      return "ns-resize";
    case "e":
    case "w":
      return "ew-resize";
    case "ne":
    case "sw":
      return "nesw-resize";
    case "nw":
    case "se":
      return "nwse-resize";
    default:
      return "move";
  }
}

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

function canRecolor(item: MoodboardLayoutItem | undefined) {
  if (!item) return false;
  return (
    item.type === "frame" ||
    item.type === "swatch" ||
    item.type === "text" ||
    item.type === "checklist" ||
    item.type === "service" ||
    item.type === "line" ||
    item.type === "arrow" ||
    item.type === "icon"
  );
}

function normalizeServiceInput(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  const handle = t.replace(/^@/, "").replace(/^instagram\.com\//i, "");
  if (/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    return `https://www.instagram.com/${handle}/`;
  }
  return t;
}

function newChecklistLine(text = ""): MoodboardChecklistLine {
  return { id: crypto.randomUUID(), text, done: false };
}

/** Card-style note (bg / sticky) vs free overlay text. */
function isNoteCard(item: MoodboardLayoutItem) {
  return (
    item.type === "text" &&
    (item.isStickyNote === true || (!!item.bg && item.isStickyNote !== false))
  );
}

function isIconAsset(icon?: string, imageUrl?: string) {
  const src = imageUrl || icon;
  if (!src) return false;
  return (
    src.startsWith("data:") ||
    src.startsWith("http") ||
    src.startsWith("/")
  );
}

async function cropImageToDataUrl(
  src: string,
  crop: CropRect,
): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const sx = clamp(crop.x, 0, 1) * img.naturalWidth;
  const sy = clamp(crop.y, 0, 1) * img.naturalHeight;
  const sw = clamp(crop.w, 0.05, 1 - crop.x) * img.naturalWidth;
  const sh = clamp(crop.h, 0.05, 1 - crop.y) * img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw));
  canvas.height = Math.max(1, Math.round(sh));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not crop image");
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

type Props = {
  board: MoodboardResult;
  onBoardUpdate?: (board: MoodboardResult) => void;
  editable?: boolean;
  /** Client share mode — feedback panel, no tools */
  clientMode?: boolean;
};

export function EditableMoodboard({
  board,
  onBoardUpdate,
  editable = true,
  clientMode = false,
}: Props) {
  const isMobile = useIsMobile();
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boardScrollRef = useRef<HTMLDivElement>(null);
  const vectorInputRef = useRef<HTMLInputElement>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<MoodboardLayoutItem[]>(() =>
    layoutFromTiles(board),
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hoverEdge, setHoverEdge] = useState<Edge | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  /** After resize, offer Fill vs Fit on this image */
  const [fitChooserId, setFitChooserId] = useState<string | null>(null);
  const [customColors, setCustomColors] = useState<string[]>([]);
  const [pickerColor, setPickerColor] = useState("#FF3B1F");
  const [emojisOpen, setEmojisOpen] = useState(false);
  const [pendingEmoji, setPendingEmoji] = useState<string | null>(null);
  const [urlPinOpen, setUrlPinOpen] = useState(false);
  const [pinUrlDraft, setPinUrlDraft] = useState("");
  const [pinningUrl, setPinningUrl] = useState(false);
  const [pendingCarousel, setPendingCarousel] = useState<{
    slides: string[];
    selected: string[];
    label: string;
    isIg: boolean;
  } | null>(null);
  const [servicePinOpen, setServicePinOpen] = useState(false);
  const [serviceUrlDraft, setServiceUrlDraft] = useState("");
  const [serviceCategoryDraft, setServiceCategoryDraft] =
    useState<ServiceCategory>("photographer");
  const [pinningService, setPinningService] = useState(false);
  const [utilsVisible, setUtilsVisible] = useState(false);
  const [boardZoom, setBoardZoom] = useState(1);
  const [boardFullscreen, setBoardFullscreen] = useState(false);
  const [toolGroup, setToolGroup] = useState<
    "add" | "edit" | "image" | "style" | "templates" | "refs" | "share" | null
  >(null);
  const [customTemplates, setCustomTemplates] = useState<BoardTemplateMeta[]>(
    [],
  );
  const [templateNameDraft, setTemplateNameDraft] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [syncingMood, setSyncingMood] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [removingBgStatus, setRemovingBgStatus] = useState("");
  const [cropping, setCropping] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [exporting, setExporting] = useState<
    "feed" | "story" | "motion" | null
  >(null);
  const [editKey, setEditKey] = useState<string | null>(board.editKey ?? null);
  const [shareUrl, setShareUrl] = useState<string | null>(
    board.shareSlug ? `/boards/${board.shareSlug}` : null,
  );
  const [copied, setCopied] = useState<"view" | "edit" | "client" | false>(
    false,
  );
  const [error, setError] = useState<string | null>(null);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [presentationNote, setPresentationNote] = useState<string | null>(
    null,
  );
  const history = useMoodboardHistory();

  useEffect(() => {
    if (!getToken()) {
      setIsPro(false);
      return;
    }
    void api<{ plan?: string }>("/auth/me")
      .then((me) => setIsPro(me.plan === "pro"))
      .catch(() => setIsPro(false));
  }, []);

  useEffect(() => {
    setCustomTemplates(
      loadCustomBoardTemplates().map((t) => ({
        id: t.id,
        label: t.label,
        description: t.description,
        builtin: false,
      })),
    );
  }, []);

  const selectedId = selectedIds[selectedIds.length - 1] ?? null;
  const selected = useMemo(
    () => items.find((i) => i.id === selectedId),
    [items, selectedId],
  );

  const palette = useMemo(() => {
    const base = [...board.palette, ...EXTRA_COLORS, ...customColors];
    return [...new Set(base.map((c) => c.toUpperCase()))];
  }, [board.palette, customColors]);

  useEffect(() => {
    setItems(layoutFromTiles(board));
    setSelectedIds([]);
    setFitChooserId(null);
    setPendingEmoji(null);
    setCropOpen(false);
    setEditKey(board.editKey ?? null);
    history.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.imageUrl, board.aesthetic, board.shareSlug]);

  /** Drop legacy full-bleed wash frames already sitting on the board. */
  useEffect(() => {
    setItems((prev) => {
      const next = prev.filter((i) => !isDecorativeItem(i));
      return next.length === prev.length ? prev : next;
    });
  }, []);

  /** Merge pins added from the parent (carousel / refs) without clobbering local edits. */
  useEffect(() => {
    if (!board.layout?.length) return;
    setItems((prev) => {
      const ids = new Set(prev.map((i) => i.id));
      const extras = board.layout!.filter((i) => !ids.has(i.id));
      if (!extras.length) return prev;
      return [...prev, ...extras.map((i) => ({ ...i }))];
    });
  }, [board.layout]);

  useEffect(() => {
    if (board.shareSlug) {
      setShareUrl(`${window.location.origin}/boards/${board.shareSlug}`);
    }
  }, [board.shareSlug]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
      dragRef.current = null;
    };
  }, []);

  /** ⌘/Ctrl + wheel zooms; otherwise wheel scrolls the board when sticky.
   *  Stops Lenis from also scrolling the page (which made upward board scroll feel stuck). */
  useEffect(() => {
    const stage = stageRef.current;
    const scroller = boardScrollRef.current;
    if (!stage || !scroller) return;

    const stopLenis = (e: WheelEvent) => {
      (e as WheelEvent & { lenisStopPropagation?: boolean }).lenisStopPropagation =
        true;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        stopLenis(e);
        const dir = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
        setBoardZoom((z) => clampZoom(z + dir));
        return;
      }

      if (!boardFullscreen) {
        const top = stage.getBoundingClientRect().top;
        // Not stuck yet — leave the event to page / Lenis
        if (top > NAV_OFFSET + 2) return;
      }

      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const maxScroll = scrollHeight - clientHeight;
      if (maxScroll <= 1) return;

      const atTop = scrollTop <= 0.5;
      const atBottom = scrollTop >= maxScroll - 0.5;
      const down = e.deltaY > 0;
      const up = e.deltaY < 0;

      // Board can move in this direction — own the gesture, don't let Lenis pan the page
      if ((down && !atBottom) || (up && !atTop)) {
        e.preventDefault();
        stopLenis(e);
        scroller.scrollTop = clamp(scrollTop + e.deltaY, 0, maxScroll);
        return;
      }

      // At board edge: release to page so sticky stage can unstick on scroll-up
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [utilsVisible, boardFullscreen]);

  /** Keep React state in sync with the browser Fullscreen API (Esc, OS exit, etc.). */
  useEffect(() => {
    const onChange = () => {
      // Mobile uses CSS immersive mode — don't let API clear it accidentally
      if (isMobileRef.current) return;
      setBoardFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!boardFullscreen || !isMobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBoardFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [boardFullscreen, isMobile]);

  async function toggleBoardFullscreen() {
    // iOS / small screens: CSS immersive stage under the nav (Fullscreen API is weak)
    if (isMobileRef.current) {
      setBoardFullscreen((v) => !v);
      return;
    }
    const el = stageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fallback to CSS immersive if Fullscreen API fails
      setBoardFullscreen((v) => !v);
    }
  }

  function nudgeZoom(delta: number) {
    setBoardZoom((z) => clampZoom(z + delta));
  }

  const boardMeta = useCallback(
    (layout: MoodboardLayoutItem[], extra?: Partial<MoodboardResult>) => ({
      ...board,
      layout,
      ...extra,
    }),
    [board],
  );

  const persist = useCallback(
    (
      next: MoodboardLayoutItem[],
      extra?: Partial<MoodboardResult>,
      historyMode: HistoryMode = true,
    ) => {
      if (editable && historyMode !== false) {
        history.recordBefore(itemsRef.current, historyMode);
      }
      itemsRef.current = next;
      setItems(next);
      onBoardUpdate?.(boardMeta(next, extra));
    },
    [boardMeta, editable, history, onBoardUpdate],
  );

  function undoLayout() {
    const prev = history.undo(itemsRef.current);
    if (!prev) return;
    itemsRef.current = prev;
    setItems(prev);
    setSelectedIds([]);
    setFitChooserId(null);
    onBoardUpdate?.(boardMeta(prev));
  }

  function redoLayout() {
    const next = history.redo(itemsRef.current);
    if (!next) return;
    itemsRef.current = next;
    setItems(next);
    setSelectedIds([]);
    setFitChooserId(null);
    onBoardUpdate?.(boardMeta(next));
  }

  function maxZ(list: MoodboardLayoutItem[]) {
    return list.reduce((m, i) => Math.max(m, i.z), 0);
  }

  function addFrame() {
    setPendingEmoji(null);
    setCropOpen(false);
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "frame",
        x: 20,
        y: 20,
        w: 40,
        h: 40,
        z,
        bg: "#F3F4F7",
        color: "#F3F4F7",
      },
    ]);
    setSelectedIds([id]);
  }

  function addNote() {
    setPendingEmoji(null);
    setCropOpen(false);
    setEmojisOpen(false);
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "text",
        x: 30,
        y: 40,
        w: 28,
        h: 14,
        z,
        label: "Note",
        text: "Edit this note…",
        bg: "#F3F4F7",
        color: "#0C0E12",
        fontFamily: MOODBOARD_FONTS[0].family,
        isStickyNote: true,
      },
    ]);
    setSelectedIds([id]);
  }

  /** Free text overlay — no card chrome, sits on top of anything. */
  function addFreeText() {
    setPendingEmoji(null);
    setCropOpen(false);
    setEmojisOpen(false);
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "text",
        x: 25,
        y: 35,
        w: 40,
        h: 10,
        z,
        text: "Type here",
        color: "#0C0E12",
        fontFamily: MOODBOARD_FONTS[0].family,
        isStickyNote: false,
      },
    ]);
    setSelectedIds([id]);
  }

  function addChecklist(kind: "todo" | "goals") {
    setPendingEmoji(null);
    setCropOpen(false);
    setEmojisOpen(false);
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    const isGoals = kind === "goals";
    persist([
      ...items,
      {
        id,
        type: "checklist",
        listKind: kind,
        x: isGoals ? 55 : 12,
        y: isGoals ? 12 : 48,
        w: 34,
        h: 28,
        z,
        label: isGoals ? "Goals" : "To-do",
        bg: isGoals ? "rgba(255,248,220,0.94)" : "#F3F4F7",
        color: "#0C0E12",
        checklistItems: [
          newChecklistLine(
            isGoals ? "Outfit for…" : "Order / buy…",
          ),
          newChecklistLine(""),
        ],
        rotate: isGoals ? 1.5 : -2,
      },
    ]);
    setSelectedIds([id]);
  }

  function patchChecklist(
    id: string,
    patch: (lines: MoodboardChecklistLine[]) => MoodboardChecklistLine[],
    historyMode: HistoryMode = "coalesce",
  ) {
    persist(
      items.map((i) => {
        if (i.id !== id || i.type !== "checklist") return i;
        return {
          ...i,
          checklistItems: patch(i.checklistItems ?? []),
        };
      }),
      undefined,
      historyMode,
    );
  }

  function updateTextLabel(id: string, label: string) {
    persist(
      items.map((i) =>
        i.id === id && i.type === "text" ? { ...i, label } : i,
      ),
      undefined,
      "coalesce",
    );
  }

  function updateChecklistLabel(id: string, label: string) {
    persist(
      items.map((i) =>
        i.id === id && i.type === "checklist" ? { ...i, label } : i,
      ),
      undefined,
      "coalesce",
    );
  }

  function pickEmoji(emoji: string) {
    setPendingEmoji(emoji);
    setEmojisOpen(false);
    setCropOpen(false);
    setSelectedIds([]);
  }

  function placeEmojiAt(xPct: number, yPct: number) {
    if (!pendingEmoji) return;
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    const x = clamp(xPct - EMOJI_W / 2, 0, 100 - EMOJI_W);
    const y = clamp(yPct - EMOJI_H / 2, 0, 100 - EMOJI_H);
    persist([
      ...items,
      {
        id,
        type: "icon",
        x,
        y,
        w: EMOJI_W,
        h: EMOJI_H,
        z,
        icon: pendingEmoji,
        label: pendingEmoji,
      },
    ]);
    setSelectedIds([id]);
    setPendingEmoji(null);
  }

  function applyFont(family: string) {
    if (!selectedId || selected?.type !== "text") return;
    persist(
      items.map((i) =>
        i.id === selectedId ? { ...i, fontFamily: family } : i,
      ),
    );
  }

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });
  }

  function addSwatch(color?: string) {
    setPendingEmoji(null);
    setCropOpen(false);
    setEmojisOpen(false);
    setUrlPinOpen(false);
    const hex = (color || pickerColor || "#FF3B1F").toUpperCase();
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "swatch",
        x: 68,
        y: 18,
        w: 18,
        h: 16,
        z,
        color: hex,
        label: hex,
      },
    ]);
    setSelectedIds([id]);
    setPickerColor(hex);
  }

  function updateSwatch(
    id: string,
    patch: { color?: string; label?: string },
  ) {
    persist(
      items.map((i) => {
        if (i.id !== id || i.type !== "swatch") return i;
        const color = (patch.color ?? i.color ?? "#000000").toUpperCase();
        const label =
          patch.label !== undefined
            ? patch.label
            : patch.color
              ? // Keep custom titles; sync label to hex when it was still the old hex
                i.label &&
                i.label.toUpperCase() !== (i.color || "").toUpperCase()
                ? i.label
                : color
              : i.label || color;
        return { ...i, color, label };
      }),
      undefined,
      patch.label !== undefined && patch.color === undefined
        ? "coalesce"
        : true,
    );
  }

  function applyColor(color: string) {
    const hex = color.toUpperCase();
    if (canRecolor(selected) && selectedId) {
      persist(
        items.map((i) => {
          if (i.id !== selectedId) return i;
          if (i.type === "frame") return { ...i, bg: hex, color: hex };
          if (i.type === "checklist" || i.type === "service")
            return { ...i, bg: hex };
          if (i.type === "text") return { ...i, color: hex };
          if (i.type === "swatch") {
            const keepName =
              i.label &&
              i.label.toUpperCase() !== (i.color || "").toUpperCase();
            return {
              ...i,
              color: hex,
              label: keepName ? i.label : hex,
            };
          }
          if (i.type === "line" || i.type === "arrow" || i.type === "icon") {
            return { ...i, stroke: hex, color: hex };
          }
          return i;
        }),
      );
      return;
    }
    addSwatch(hex);
  }

  function onCustomColor(e: ChangeEvent<HTMLInputElement>) {
    const hex = e.target.value.toUpperCase();
    setPickerColor(hex);
    if (!customColors.includes(hex)) {
      setCustomColors((prev) => [...prev, hex]);
    }
    applyColor(hex);
  }

  async function onImportVector(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("Icon must be 2MB or smaller");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (!dataUrl) return;
      const z = maxZ(items) + 1;
      const id = crypto.randomUUID();
      persist([
        ...items,
        {
          id,
          type: "icon",
          x: 42,
          y: 38,
          w: 12,
          h: 10,
          z,
          icon: dataUrl,
          imageUrl: dataUrl,
          label: file.name,
        },
      ]);
      setSelectedIds([id]);
      setEmojisOpen(false);
      setPendingEmoji(null);
    } catch {
      setError("Could not import icon");
    }
  }

  async function onImportPicture(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 8_000_000) {
      setError("Picture must be 8MB or smaller");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (!dataUrl) return;
      const z = maxZ(items) + 1;
      const id = crypto.randomUUID();
      persist([
        ...items,
        {
          id,
          type: "image",
          x: 30,
          y: 25,
          w: 36,
          h: 42,
          z,
          imageUrl: dataUrl,
          label: file.name,
        },
      ]);
      setSelectedIds([id]);
      setPendingEmoji(null);
      setCropOpen(false);
    } catch {
      setError("Could not import picture");
    }
  }

  async function removeBackground() {
    if (!selected || selected.type !== "image" || !selected.imageUrl) {
      setError("Select a picture first, then remove its background");
      return;
    }
    const itemId = selected.id;
    const sourceUrl = selected.imageUrl;

    // Force the loading UI to paint before the heavy WASM work starts.
    flushSync(() => {
      setRemovingBg(true);
      setRemovingBgStatus("Preparing…");
      setError(null);
      setCropOpen(false);
    });
    await new Promise<void>((r) =>
      requestAnimationFrame(() => requestAnimationFrame(() => r())),
    );

    const started = Date.now();
    const tick = window.setInterval(() => {
      const s = Math.round((Date.now() - started) / 1000);
      setRemovingBgStatus((prev) => {
        if (prev.startsWith("Downloading") || prev.startsWith("Preparing")) {
          return prev;
        }
        return `Cutting… ${s}s (page may pause briefly)`;
      });
    }, 500);

    try {
      setRemovingBgStatus("Loading model…");
      const { removeBackground: cutout } = await import(
        "@imgly/background-removal"
      );
      const src = mediaDisplayUrl(sourceUrl);
      setRemovingBgStatus("Cutting… (page may pause briefly)");
      const onProgress = (key: string, current: number, total: number) => {
        const pct = total > 0 ? Math.round((current / total) * 100) : 0;
        setRemovingBgStatus(`Downloading ${key}… ${pct}%`);
      };
      let blob: Blob;
      try {
        blob = await cutout(src, {
          proxyToWorker: true,
          device: "gpu",
          model: "isnet_fp16",
          progress: onProgress,
        });
      } catch {
        setRemovingBgStatus("Retrying on CPU…");
        blob = await cutout(src, {
          proxyToWorker: true,
          device: "cpu",
          model: "isnet_fp16",
          progress: onProgress,
        });
      }
      setRemovingBgStatus("Finishing…");
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read cutout"));
        reader.readAsDataURL(blob);
      });
      const next = items.map((i) =>
        i.id === itemId
          ? {
              ...i,
              originalImageUrl: i.originalImageUrl || i.imageUrl,
              imageUrl: dataUrl,
              label: i.label || "Cutout",
            }
          : i,
      );
      persist(next);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Background removal failed — try again on a clear subject photo",
      );
    } finally {
      window.clearInterval(tick);
      setRemovingBg(false);
      setRemovingBgStatus("");
    }
  }

  function openCrop() {
    if (!selected || selected.type !== "image" || !selected.imageUrl) {
      setError("Select a picture first, then crop");
      return;
    }
    setPendingEmoji(null);
    setCropOpen(true);
  }

  async function applyCrop(crop: CropRect) {
    if (!selected || selected.type !== "image" || !selected.imageUrl) return;
    setCropping(true);
    setError(null);
    try {
      const dataUrl = await cropImageToDataUrl(
        mediaDisplayUrl(selected.imageUrl),
        crop,
      );
      // Shrink the tile to the cropped region so object-cover doesn't zoom in.
      const nextW = Math.max(MIN_W, selected.w * crop.w);
      const nextH = Math.max(MIN_H, selected.h * crop.h);
      const nextX = clamp(selected.x + selected.w * crop.x, 0, 100 - nextW);
      const nextY = clamp(selected.y + selected.h * crop.y, 0, 100 - nextH);
      persist(
        items.map((i) =>
          i.id === selected.id
            ? {
                ...i,
                originalImageUrl: i.originalImageUrl || i.imageUrl,
                imageUrl: dataUrl,
                label: i.label || "Cropped",
                x: nextX,
                y: nextY,
                w: nextW,
                h: nextH,
              }
            : i,
        ),
      );
      setCropOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Crop failed");
    } finally {
      setCropping(false);
    }
  }

  function removeSelected() {
    if (!selectedIds.length) return;
    const drop = new Set(selectedIds);
    persist(items.filter((i) => !drop.has(i.id)));
    setSelectedIds([]);
    setCropOpen(false);
  }

  function selectAll() {
    setSelectedIds(items.filter((i) => !isDecorativeItem(i)).map((i) => i.id));
  }

  function bringForward() {
    if (!selectedIds.length) return;
    let top = maxZ(items);
    const bump = new Set(selectedIds);
    persist(items.map((i) => (bump.has(i.id) ? { ...i, z: ++top } : i)));
  }

  function duplicateSelected() {
    if (!selectedIds.length) return;
    let z = maxZ(items);
    const clones: MoodboardLayoutItem[] = [];
    const newIds: string[] = [];
    for (const id of selectedIds) {
      const src = items.find((i) => i.id === id);
      if (!src) continue;
      const nid = crypto.randomUUID();
      newIds.push(nid);
      clones.push({
        ...src,
        id: nid,
        x: clamp(src.x + 4, 0, 100 - src.w),
        y: clamp(src.y + 4, 0, 100 - src.h),
        z: ++z,
      });
    }
    if (!clones.length) return;
    persist([...items, ...clones]);
    setSelectedIds(newIds);
  }

  function isFlippable(it: MoodboardLayoutItem | undefined) {
    return it?.type === "image" || it?.type === "icon";
  }

  function isRotatable(it: MoodboardLayoutItem | undefined) {
    if (!it || isDecorativeItem(it)) return false;
    return (
      it.type === "image" ||
      it.type === "icon" ||
      it.type === "checklist" ||
      it.type === "service" ||
      it.type === "text" ||
      it.type === "frame" ||
      it.type === "swatch"
    );
  }

  function flipSelected() {
    const flipIds = new Set(
      selectedIds.filter((id) => isFlippable(items.find((i) => i.id === id))),
    );
    if (!flipIds.size) return;
    persist(
      items.map((i) => (flipIds.has(i.id) ? { ...i, flipX: !i.flipX } : i)),
    );
  }

  function setSelectedRotate(deg: number, commit: boolean) {
    const rotateIds = new Set(
      selectedIds.filter((id) => isRotatable(items.find((i) => i.id === id))),
    );
    if (!rotateIds.size) return;
    const nextDeg = normalizeRotateDeg(deg);
    const nextItems = items.map((i) =>
      rotateIds.has(i.id)
        ? { ...i, rotate: nextDeg === 0 ? undefined : nextDeg }
        : i,
    );
    if (commit) persist(nextItems);
    else setItems(nextItems);
  }

  const canFlip = selectedIds.some((id) =>
    isFlippable(items.find((i) => i.id === id)),
  );
  const canRotate = selectedIds.some((id) =>
    isRotatable(items.find((i) => i.id === id)),
  );

  const selectedRotateDeg = normalizeRotateDeg(
    selected && isRotatable(selected) ? (selected.rotate ?? 0) : 0,
  );

  const rotateControl = (
    <div
      className={`inline-flex h-9 items-center gap-2 border border-foreground/15 px-2 ${
        canRotate ? "" : "opacity-40"
      }`}
      title="Drag to set rotation (−180° to 180°)"
    >
      <RotateCw className="size-3.5 shrink-0 text-foreground/60" />
      <input
        type="range"
        min={-180}
        max={180}
        step={1}
        disabled={!canRotate}
        value={canRotate ? selectedRotateDeg : 0}
        aria-label="Rotation degrees"
        className="h-1 w-28 cursor-pointer accent-[var(--signal)] disabled:cursor-not-allowed"
        onInput={(e) =>
          setSelectedRotate(Number(e.currentTarget.value), false)
        }
        onChange={(e) =>
          setSelectedRotate(Number(e.currentTarget.value), true)
        }
        onPointerUp={(e) =>
          setSelectedRotate(Number(e.currentTarget.value), true)
        }
      />
      <span className="min-w-[2.75rem] text-right text-[0.7rem] font-semibold tabular-nums text-foreground/80">
        {canRotate ? `${Math.round(selectedRotateDeg)}°` : "—"}
      </span>
      <button
        type="button"
        className="h-6 border border-foreground/15 px-1.5 text-[0.65rem] font-medium hover:border-foreground/40 disabled:opacity-40"
        disabled={!canRotate || selectedRotateDeg === 0}
        title="Reset rotation"
        onClick={() => setSelectedRotate(0, true)}
      >
        0°
      </button>
    </div>
  );

  function nudgeSelected(dx: number, dy: number) {
    if (!selectedIds.length) return;
    const ids = new Set(selectedIds);
    persist(
      items.map((i) =>
        ids.has(i.id)
          ? {
              ...i,
              x: clamp(i.x + dx, 0, 100 - i.w),
              y: clamp(i.y + dy, 0, 100 - i.h),
            }
          : i,
      ),
    );
  }

  useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing =
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable);
      if (typing) return;

      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redoLayout();
        else undoLayout();
        return;
      }
      if (meta && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redoLayout();
        return;
      }
      if (meta && e.key.toLowerCase() === "a") {
        e.preventDefault();
        selectAll();
        return;
      }
      if (meta && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (e.key === "Escape") {
        setSelectedIds([]);
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeSelected();
        return;
      }
      if (e.key === "]") {
        e.preventDefault();
        bringForward();
        return;
      }
      const step = e.shiftKey ? 5 : 1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        nudgeSelected(-step, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nudgeSelected(step, 0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        nudgeSelected(0, -step);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        nudgeSelected(0, step);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable, items, selectedIds, history.version]);

  function refreshCustomTemplates() {
    setCustomTemplates(
      loadCustomBoardTemplates().map((t) => ({
        id: t.id,
        label: t.label,
        description: t.description,
        builtin: false,
      })),
    );
  }

  function applyBoardTemplate(templateId: string) {
    const isCustom = templateId.startsWith("custom-");
    const additions = buildBoardTemplateAdditions(
      templateId,
      isCustom ? [] : items,
      isCustom ? 0 : maxZ(items),
    );
    if (!additions.length) {
      setError("That template is already on the board (or empty)");
      return;
    }
    setError(null);
    // Built-ins add missing pieces; custom kits replace the board (undoable)
    const next = isCustom ? additions : [...items, ...additions];
    persist(next);
    const first =
      additions.find((i) => i.type === "service") ||
      additions.find((i) => i.type === "checklist") ||
      additions[0];
    if (first) setSelectedIds([first.id]);
  }

  function saveCurrentAsTemplate() {
    const name = templateNameDraft.trim();
    if (!name) {
      setError("Name your template first");
      setSavingTemplate(true);
      return;
    }
    if (!items.length) {
      setError("Add something to the board before saving a template");
      return;
    }
    saveCustomBoardTemplate(name, items);
    setTemplateNameDraft("");
    setSavingTemplate(false);
    refreshCustomTemplates();
    setError(null);
  }

  function removeCustomTemplate(id: string) {
    deleteCustomBoardTemplate(id);
    refreshCustomTemplates();
  }

  function runAutoLayout(density: CollageDensity) {
    const next = applyAutoLayout(items, density);
    persist(next, { density });
  }

  function fillSelectedSlot() {
    const selectedItems = selectedIds
      .map((id) => items.find((i) => i.id === id))
      .filter((i): i is MoodboardLayoutItem => Boolean(i));
    const image = selectedItems.find((i) => i.type === "image" && i.imageUrl);
    const target = selectedItems.find(
      (i) => i.id !== image?.id && listFillTargets([i]).length > 0,
    );
    if (!image || !target) {
      setError(
        "Select an image and a template slot (frame or service), then Fill slot",
      );
      return;
    }
    const next = fillSlotFromImage(items, image.id, target.id);
    if (!next) {
      setError("Couldn’t fill that slot");
      return;
    }
    setError(null);
    persist(next);
    setSelectedIds([image.id]);
  }

  function fillEmptySlotsFromSelection() {
    const imageIds = selectedIds.filter((id) => {
      const i = items.find((x) => x.id === id);
      return i?.type === "image" && i.imageUrl;
    });
    const next = autoFillEmptySlots(
      items,
      imageIds.length ? imageIds : undefined,
    );
    if (next === items) {
      setError("No empty slots to fill — add a template, then try again");
      return;
    }
    setError(null);
    persist(next);
  }

  async function runMoodSync() {
    const sourceId =
      selected?.type === "image" && selected.imageUrl
        ? selected.id
        : items.find((i) => i.isCover)?.id ||
          items.find((i) => i.type === "image" && i.imageUrl)?.id ||
          null;
    setSyncingMood(true);
    setError(null);
    try {
      const result = await syncMoodFromImage(items, board, sourceId);
      persist(result.items, result.boardPatch);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Mood sync failed");
    } finally {
      setSyncingMood(false);
    }
  }

  /** Lock selected image(s) as sacred refs and spawn editable working copies. */
  function makeWorkingCopies() {
    const targets = selectedIds
      .map((id) => items.find((i) => i.id === id))
      .filter((i): i is MoodboardLayoutItem => Boolean(i && i.type === "image"));
    if (!targets.length) return;
    let z = maxZ(items);
    const lockedIds = new Set(targets.map((t) => t.id));
    const clones: MoodboardLayoutItem[] = [];
    const newIds: string[] = [];
    for (const src of targets) {
      const nid = crypto.randomUUID();
      newIds.push(nid);
      clones.push({
        ...src,
        id: nid,
        x: clamp(src.x + 5, 0, 100 - src.w),
        y: clamp(src.y + 5, 0, 100 - src.h),
        z: ++z,
        isReference: false,
        locked: false,
        underlay: false,
        opacity: 1,
        label: src.label?.trim()
          ? `${src.label.replace(/\s·\swork$/i, "")} · work`
          : "Working copy",
        originalImageUrl: src.originalImageUrl || src.imageUrl,
      });
    }
    persist([
      ...items.map((i) =>
        lockedIds.has(i.id)
          ? {
              ...i,
              isReference: true,
              locked: true,
              label: i.label?.trim() ? i.label : "Ref",
            }
          : i,
      ),
      ...clones,
    ]);
    setSelectedIds(newIds);
  }

  function toggleReferenceLock() {
    if (!selectedIds.length) return;
    persist(
      items.map((i) => {
        if (!selectedIds.includes(i.id) || i.type !== "image") return i;
        const next = !i.isReference;
        return {
          ...i,
          isReference: next,
          locked: next,
        };
      }),
    );
  }

  function toggleUnderlay() {
    if (!selectedIds.length) return;
    persist(
      items.map((i) => {
        if (!selectedIds.includes(i.id)) return i;
        const next = !i.underlay;
        return {
          ...i,
          underlay: next,
          opacity: next ? 0.35 : 1,
          z: next ? Math.min(i.z, 3) : Math.max(i.z, maxZ(items) + 1),
        };
      }),
    );
  }

  function setItemOpacity(id: string, opacity: number) {
    persist(
      items.map((i) =>
        i.id === id
          ? {
              ...i,
              opacity: clamp(opacity, 0.1, 1),
              underlay: opacity < 0.55,
            }
          : i,
      ),
    );
  }

  async function extractColorsFromSelected() {
    const img = selected?.type === "image" ? selected : null;
    if (!img?.imageUrl) return;
    setError(null);
    try {
      const colors = await extractPaletteFromImageUrl(
        mediaDisplayUrl(img.imageUrl),
        5,
      );
      let z = maxZ(items);
      const bricks: MoodboardLayoutItem[] = colors.map((color, i) => ({
        id: crypto.randomUUID(),
        type: "swatch" as const,
        x: clamp(img.x + img.w + 1.5, 0, 88),
        y: clamp(img.y + i * 8, 0, 90),
        w: 10,
        h: 7,
        z: ++z,
        color,
        label: color,
      }));
      persist([...items, ...bricks], {
        palette: [...new Set([...(board.palette || []), ...colors])],
      });
      setSelectedIds(bricks.map((b) => b.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t sample colors",
      );
    }
  }

  function updateImageCredit(
    id: string,
    patch: { credit?: string; creditUrl?: string },
  ) {
    persist(
      items.map((i) =>
        i.id === id && i.type === "image" ? { ...i, ...patch } : i,
      ),
      undefined,
      "coalesce",
    );
  }

  function exportCredits() {
    const lines = items
      .filter((i) => i.type === "image" && (i.credit || i.creditUrl || i.label))
      .map((i, n) => {
        const name = i.credit || i.label || `Pin ${n + 1}`;
        const url = i.creditUrl || "";
        return url ? `${n + 1}. ${name} — ${url}` : `${n + 1}. ${name}`;
      });
    const body =
      lines.length > 0
        ? `Picko — credits\n${board.title || "Board"}\n\n${lines.join("\n")}\n`
        : `Picko — credits\n${board.title || "Board"}\n\n(No credits on pins yet — add Credit on an image.)\n`;
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `picko-credits-${board.aesthetic || "board"}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function addEmptyService(category: ServiceCategory = serviceCategoryDraft) {
    setPendingEmoji(null);
    setCropOpen(false);
    setEmojisOpen(false);
    setUrlPinOpen(false);
    setServicePinOpen(true);
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "service",
        x: 36,
        y: 28,
        w: 28,
        h: 32,
        z,
        label: serviceCategoryLabel(category),
        serviceCategory: category,
        serviceHandle: "",
        serviceUrl: "",
        serviceNotes: "",
        bg: "#F7F6F2",
        color: "#0C0E12",
      },
    ]);
    setSelectedIds([id]);
  }

  function updateService(
    id: string,
    patch: Partial<
      Pick<
        MoodboardLayoutItem,
        | "label"
        | "serviceCategory"
        | "serviceHandle"
        | "serviceUrl"
        | "serviceNotes"
        | "imageUrl"
        | "bg"
      >
    >,
  ) {
    const typing =
      patch.label !== undefined ||
      patch.serviceHandle !== undefined ||
      patch.serviceUrl !== undefined ||
      patch.serviceNotes !== undefined;
    persist(
      items.map((i) => {
        if (i.id !== id || i.type !== "service") return i;
        const next = { ...i, ...patch };
        if (patch.serviceCategory && !patch.label) {
          const prevLabel = serviceCategoryLabel(i.serviceCategory);
          if (!i.label || i.label === prevLabel) {
            next.label = serviceCategoryLabel(patch.serviceCategory);
          }
        }
        return next;
      }),
      undefined,
      typing ? "coalesce" : true,
    );
  }

  async function pinServiceFromUrl(raw: string) {
    const normalized = normalizeServiceInput(raw);
    if (!normalized || pinningService) return;
    setPinningService(true);
    setError(null);
    try {
      const resolved = await api<ResolveResult>("/inspo/resolve", {
        method: "POST",
        body: { url: normalized },
        auth: false,
      });
      const handle =
        (resolved.handle || "").replace(/^@/, "") ||
        (() => {
          try {
            const u = new URL(resolved.pageUrl || normalized);
            if (u.hostname.includes("instagram")) {
              const part = u.pathname.split("/").filter(Boolean)[0];
              if (part && !["p", "reel", "reels", "tv"].includes(part)) {
                return part;
              }
            }
          } catch {
            /* ignore */
          }
          return "";
        })();
      const imageUrl =
        resolved.imageUrl ||
        resolved.images?.find((u) => Boolean(u)) ||
        "";
      const z = maxZ(items) + 1;
      const id = crypto.randomUUID();
      const label =
        resolved.authorName?.replace(/^@/, "") ||
        resolved.title?.slice(0, 40) ||
        serviceCategoryLabel(serviceCategoryDraft);
      persist([
        ...items,
        {
          id,
          type: "service",
          x: 34,
          y: 24,
          w: 30,
          h: 36,
          z,
          label,
          imageUrl: imageUrl || undefined,
          serviceCategory: serviceCategoryDraft,
          serviceHandle: handle,
          serviceUrl: resolved.pageUrl || normalized,
          serviceNotes: "",
          bg: "#F7F6F2",
          color: "#0C0E12",
        },
      ]);
      setSelectedIds([id]);
      setServiceUrlDraft("");
      setServicePinOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t pin that service",
      );
    } finally {
      setPinningService(false);
    }
  }

  function runPreset(presetId: string) {
    const { board: nextBoard, items: nextItems } = applyAestheticPreset(
      board,
      items,
      presetId,
    );
    history.recordBefore(itemsRef.current, true);
    itemsRef.current = nextItems;
    setItems(nextItems);
    onBoardUpdate?.(nextBoard);
  }

  function toggleToolGroup(
    group: NonNullable<typeof toolGroup>,
  ) {
    setToolGroup((prev) => (prev === group ? null : group));
    if (group !== "add") {
      setEmojisOpen(false);
      setPendingEmoji(null);
      setUrlPinOpen(false);
      setServicePinOpen(false);
    }
  }

  function pinImage(imageUrl: string, label?: string) {
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "image",
        x: 28,
        y: 22,
        w: 28,
        h: 34,
        z,
        imageUrl,
        label: label || "Pinned",
      },
    ]);
    setSelectedIds([id]);
  }

  function pinShopMatch(m: ShopMatch) {
    if (!m.imageUrl) return;
    pinImage(m.imageUrl, m.title);
  }

  function pinImagesFromCarousel(
    slides: string[],
    label: string,
    isIg: boolean,
  ) {
    if (!slides.length) return;
    let z = maxZ(items);
    const additions: MoodboardLayoutItem[] = slides.map((imageUrl, i) => {
      z += 1;
      const col = i % 3;
      const row = Math.floor(i / 3);
      return {
        id: crypto.randomUUID(),
        type: "image" as const,
        x: 18 + col * 22,
        y: 16 + row * 28,
        w: isIg ? 20 : 22,
        h: isIg ? 28 : 26,
        z,
        imageUrl,
        label:
          slides.length > 1
            ? `${label.slice(0, 36)} · ${i + 1}`.slice(0, 48)
            : label.slice(0, 48),
        cardStyle: isIg ? ("polaroid" as const) : ("plain" as const),
        bg: isIg ? "#F7F6F2" : undefined,
        rotate: isIg ? (i % 2 === 0 ? -1.6 : 1.4) : undefined,
      };
    });
    persist([...items, ...additions]);
    setSelectedIds(additions.map((a) => a.id));
  }

  async function pinFromUrl(raw: string) {
    const url = raw.trim();
    if (!url || pinningUrl) return;
    setPinningUrl(true);
    setError(null);
    setPendingCarousel(null);
    try {
      const resolved = await api<ResolveResult>("/inspo/resolve", {
        method: "POST",
        body: { url },
        auth: false,
      });
      const slides = (
        resolved.images?.length
          ? resolved.images
          : resolved.imageUrl
            ? [resolved.imageUrl]
            : []
      ).filter(Boolean);
      if (!slides.length) throw new Error("No image found at that link");
      const handle = (resolved.handle || "").replace(/^@/, "");
      const label = (
        (handle ? `@${handle}` : null) ||
        resolved.authorName ||
        resolved.title ||
        "From URL"
      ).slice(0, 48);
      const isIg = resolved.source === "instagram";
      if (slides.length > 1) {
        setPendingCarousel({
          slides,
          selected: [slides[0]!],
          label,
          isIg,
        });
        setPinUrlDraft("");
        return;
      }
      pinImagesFromCarousel(slides, label, isIg);
      setPinUrlDraft("");
      setUrlPinOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t pin that URL",
      );
    } finally {
      setPinningUrl(false);
    }
  }

  function toggleCarouselSlide(src: string) {
    setPendingCarousel((p) => {
      if (!p) return p;
      if (p.selected.includes(src)) {
        if (p.selected.length <= 1) return p;
        return { ...p, selected: p.selected.filter((s) => s !== src) };
      }
      return { ...p, selected: [...p.selected, src] };
    });
  }

  function confirmCarouselPins() {
    if (!pendingCarousel?.selected.length) return;
    pinImagesFromCarousel(
      pendingCarousel.selected,
      pendingCarousel.label,
      pendingCarousel.isIg,
    );
    setPendingCarousel(null);
    setUrlPinOpen(false);
  }

  async function exportPng(kind: "feed" | "story") {
    if (!boardRef.current) return;
    setExporting(kind);
    setError(null);
    try {
      const el = boardRef.current;
      const targetW = 1080;
      const targetH = kind === "story" ? 1920 : 1350;
      const dataUrl = await toPng(el, {
        cacheBust: true,
        pixelRatio: Math.max(2, targetW / Math.max(el.clientWidth, 1)),
        backgroundColor: "#e6e8ed",
      });
      const img = new Image();
      img.src = dataUrl;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Export failed");
      ctx.fillStyle = "#e6e8ed";
      ctx.fillRect(0, 0, targetW, targetH);
      const scale = Math.min(targetW / img.width, targetH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (targetW - dw) / 2;
      const dy = (targetH - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      if (board.title) {
        ctx.fillStyle = "rgba(12,14,18,0.55)";
        ctx.fillRect(0, targetH - Math.round(targetH * 0.16), targetW, Math.round(targetH * 0.16));
        ctx.fillStyle = "#ffffff";
        ctx.font = `600 ${Math.round(targetW * 0.045)}px system-ui, sans-serif`;
        ctx.fillText(
          board.title.slice(0, 48),
          Math.round(targetW * 0.06),
          targetH - Math.round(targetH * 0.07),
        );
      }
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `picko-${kind}-${board.aesthetic}.png`;
      a.click();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(null);
    }
  }

  async function exportMotion() {
    if (!isPro) {
      setPricingOpen(true);
      return;
    }
    if (!boardRef.current) return;
    setExporting("motion");
    setError(null);
    setPresentationNote(null);
    try {
      const blob = await exportMoodboardMotion({
        boardEl: boardRef.current,
        title: board.title,
        aesthetic: board.aesthetic,
        kind: "story",
        durationMs: 7500,
        fps: 30,
      });
      const safe =
        (board.aesthetic || "look").replace(/[^a-z0-9-_]+/gi, "-") || "look";
      downloadBlob(blob, `picko-motion-${safe}.webm`);
      setPresentationNote("Motion saved (~7.5s story WebM).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Motion export failed");
    } finally {
      setExporting(null);
    }
  }

  function ensureEditKey() {
    if (editKey) return editKey;
    const key = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    setEditKey(key);
    return key;
  }

  function onBoardPointerDown(e: ReactPointerEvent) {
    if (!editable) return;
    if (pendingEmoji && boardRef.current) {
      e.preventDefault();
      const rect = boardRef.current.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      placeEmojiAt(xPct, yPct);
      return;
    }
    setSelectedIds([]);
    setFitChooserId(null);
  }

  function applyDragAt(clientX: number, clientY: number) {
    const drag = dragRef.current;
    const boardEl = boardRef.current;
    if (!drag || !boardEl) return;
    const boardRect = boardEl.getBoundingClientRect();
    const bw = Math.max(boardRect.width, 1);
    const bh = Math.max(boardRect.height, 1);
    const dx = ((clientX - drag.startX) / bw) * 100;
    const dy = ((clientY - drag.startY) / bh) * 100;
    const orig = drag.orig;

    if (drag.kind === "move") {
      drag.liveX = clamp(orig.x + dx, 0, 100 - orig.w);
      drag.liveY = clamp(orig.y + dy, 0, 100 - orig.h);
      drag.liveW = orig.w;
      drag.liveH = orig.h;
    } else {
      const edge = drag.edge || "";
      let x = orig.x;
      let y = orig.y;
      let w = orig.w;
      let h = orig.h;
      if (edge.includes("e")) w = clamp(orig.w + dx, MIN_W, 100 - orig.x);
      if (edge.includes("s")) h = clamp(orig.h + dy, MIN_H, 100 - orig.y);
      if (edge.includes("w")) {
        const nextW = clamp(orig.w - dx, MIN_W, orig.x + orig.w);
        x = orig.x + orig.w - nextW;
        w = nextW;
      }
      if (edge.includes("n")) {
        const nextH = clamp(orig.h - dy, MIN_H, orig.y + orig.h);
        y = orig.y + orig.h - nextH;
        h = nextH;
      }
      drag.liveX = x;
      drag.liveY = y;
      drag.liveW = Math.max(MIN_W, w);
      drag.liveH = Math.max(MIN_H, h);
    }

    // Direct DOM — avoid React re-renders on every touchmove (mobile lag)
    if (drag.raf) return;
    drag.raf = requestAnimationFrame(() => {
      const d = dragRef.current;
      if (!d) return;
      d.raf = 0;
      d.el.style.left = `${d.liveX}%`;
      d.el.style.top = `${d.liveY}%`;
      if (d.kind === "resize") {
        d.el.style.width = `${d.liveW}%`;
        d.el.style.height = `${d.liveH}%`;
      }
    });
  }

  function endItemDrag() {
    const drag = dragRef.current;
    dragCleanupRef.current?.();
    dragCleanupRef.current = null;
    stageRef.current?.classList.remove("moodboard-stage-dragging");
    if (!drag) return;
    if (drag.raf) {
      cancelAnimationFrame(drag.raf);
      drag.raf = 0;
    }
    dragRef.current = null;

    const moved =
      drag.liveX !== drag.orig.x ||
      drag.liveY !== drag.orig.y ||
      drag.liveW !== drag.orig.w ||
      drag.liveH !== drag.orig.h;

    const nextItems = itemsRef.current.map((it) =>
      it.id === drag.id
        ? {
            ...it,
            x: drag.liveX,
            y: drag.liveY,
            w: drag.liveW,
            h: drag.liveH,
          }
        : it,
    );

    if (moved && editable) {
      history.pushPast(drag.historyBase);
      itemsRef.current = nextItems;
      setItems(nextItems);
      onBoardUpdate?.(boardMeta(nextItems));
    } else {
      // Click-only: keep bring-to-front z without an undo step
      itemsRef.current = nextItems;
      setItems(nextItems);
      onBoardUpdate?.(boardMeta(nextItems));
    }

    if (
      drag.kind === "resize" &&
      drag.orig.type === "image" &&
      drag.orig.imageUrl
    ) {
      setFitChooserId(drag.id);
    }
  }

  function beginItemInteraction(
    e: ReactPointerEvent,
    item: MoodboardLayoutItem,
    edge: Edge | null,
    captureEl: HTMLElement,
  ) {
    if (isDecorativeItem(item)) return;
    if (e.shiftKey) {
      setSelectedIds((prev) =>
        prev.includes(item.id)
          ? prev.filter((id) => id !== item.id)
          : [...prev, item.id],
      );
      return;
    }
    // Sacred refs / locked — select only, no drag/resize
    if (isImmobileItem(item)) {
      setSelectedIds([item.id]);
      return;
    }
    // Drop any in-flight drag before starting a new one
    dragCleanupRef.current?.();
    dragCleanupRef.current = null;
    if (dragRef.current?.raf) cancelAnimationFrame(dragRef.current.raf);
    dragRef.current = null;

    e.preventDefault();
    setSelectedIds([item.id]);
    if (fitChooserId && fitChooserId !== item.id) setFitChooserId(null);

    const startX = e.clientX;
    const startY = e.clientY;
    // Snapshot layout from the live list — `item` can be a stale render closure.
    const live = itemsRef.current.find((i) => i.id === item.id) ?? item;
    const historyBase = history.cloneLayout(itemsRef.current);
    const top = maxZ(itemsRef.current) + 1;
    setItems((prev) => {
      const next = prev.map((i) => (i.id === item.id ? { ...i, z: top } : i));
      itemsRef.current = next;
      return next;
    });

    dragRef.current = {
      kind: edge ? "resize" : "move",
      id: item.id,
      edge: edge ?? undefined,
      startX,
      startY,
      orig: { ...live, z: top },
      el: captureEl,
      liveX: live.x,
      liveY: live.y,
      liveW: live.w,
      liveH: live.h,
      raf: 0,
      historyBase,
    };

    const pointerId = e.pointerId;
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      ev.preventDefault();
      applyDragAt(ev.clientX, ev.clientY);
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      endItemDrag();
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    dragCleanupRef.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      try {
        captureEl.releasePointerCapture(pointerId);
      } catch {
        /* ignore */
      }
    };
    stageRef.current?.classList.add("moodboard-stage-dragging");
    try {
      captureEl.setPointerCapture(pointerId);
    } catch {
      /* ignore */
    }
  }

  function onEdgeHitPointerDown(
    e: ReactPointerEvent,
    item: MoodboardLayoutItem,
    edge: Edge,
  ) {
    if (!editable || pendingEmoji) return;
    e.stopPropagation();
    e.preventDefault();
    const parent = (e.currentTarget as HTMLElement).parentElement;
    beginItemInteraction(
      e,
      item,
      edge,
      parent || (e.currentTarget as HTMLElement),
    );
  }

  function onItemPointerDown(
    e: ReactPointerEvent,
    item: MoodboardLayoutItem,
  ) {
    if (!editable) return;
    if (pendingEmoji) {
      e.stopPropagation();
      if (boardRef.current) {
        const rect = boardRef.current.getBoundingClientRect();
        placeEmojiAt(
          ((e.clientX - rect.left) / rect.width) * 100,
          ((e.clientY - rect.top) / rect.height) * 100,
        );
      }
      return;
    }
    e.stopPropagation();
    // Stop scroll/zoom from winning the gesture before capture + touch-action apply
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    // Notes / checklists use a top drag bar — never treat the chrome as north-resize
    // (that made sticky notes feel like they “snap” or stretch instead of moving).
    const usesDragBar =
      item.type === "checklist" ||
      item.type === "service" ||
      (item.type === "text" && isNoteCard(item));
    // On mobile, prefer move unless the pointer is clearly on a corner (zones handle that).
    const edge =
      usesDragBar || isMobileRef.current
        ? null
        : hitEdge(
            e.clientX - rect.left,
            e.clientY - rect.top,
            rect.width,
            rect.height,
          );
    beginItemInteraction(e, item, edge, el);
  }

  function setObjectFit(id: string, objectFit: "cover" | "contain") {
    persist(
      items.map((i) => (i.id === id ? { ...i, objectFit } : i)),
    );
    setFitChooserId(null);
  }

  function setCardStyle(id: string, cardStyle: "plain" | "polaroid") {
    persist(
      items.map((i) => {
        if (i.id !== id || i.type !== "image") return i;
        if (cardStyle === "polaroid") {
          return {
            ...i,
            cardStyle,
            label: i.label?.trim() ? i.label : "ref",
            bg: i.bg || "#F7F6F2",
            // Slight scrapbook tilt if none yet
            rotate:
              i.rotate ??
              (i.id.charCodeAt(0) % 2 === 0 ? -2.2 : 1.8),
          };
        }
        return { ...i, cardStyle: "plain" };
      }),
    );
  }

  function updateImageLabel(id: string, label: string) {
    persist(
      items.map((i) =>
        i.id === id && i.type === "image" ? { ...i, label } : i,
      ),
      undefined,
      "coalesce",
    );
  }

  function onItemPointerMove(
    e: ReactPointerEvent,
    item: MoodboardLayoutItem,
  ) {
    if (!editable || pendingEmoji) return;
    const boardEl = boardRef.current;
    if (!boardEl) return;

    if (!dragRef.current) {
      const el = e.currentTarget as HTMLElement;
      const usesDragBar =
        item.type === "checklist" ||
        item.type === "service" ||
        (item.type === "text" && isNoteCard(item));
      if (usesDragBar || isMobileRef.current) {
        setHoverEdge(null);
        el.style.cursor = "move";
        return;
      }
      const rect = el.getBoundingClientRect();
      const edge = hitEdge(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      );
      setHoverEdge(edge);
      el.style.cursor = cursorForEdge(edge);
      return;
    }

    if (dragRef.current.id !== item.id) return;
    e.preventDefault();
    applyDragAt(e.clientX, e.clientY);
  }

  function onItemPointerUp() {
    endItemDrag();
  }

  function updateText(id: string, text: string) {
    persist(
      items.map((i) => (i.id === id ? { ...i, text } : i)),
      undefined,
      "coalesce",
    );
  }

  function boardViewUrl(slug: string) {
    return `${window.location.origin}/boards/${slug}`;
  }

  /** Persist layout while editing (edit key). Does not require account. */
  async function persistDraft(): Promise<{
    viewUrl: string;
    editUrl: string;
  } | null> {
    const key = ensureEditKey();
    const slug = board.shareSlug;
    if (!slug) {
      setError("This board has no link yet — generate it from Inspo first.");
      return null;
    }
    const payload = {
      ...boardMeta(items),
      editKey: key,
      shareSlug: slug,
    };
    setSaving(true);
    setError(null);
    try {
      await api<SavedMoodboard>(`/inspo/moodboards/${slug}`, {
        method: "PUT",
        body: { payload, editKey: key },
        auth: false,
      });
      const viewUrl = boardViewUrl(slug);
      setShareUrl(viewUrl);
      onBoardUpdate?.(payload);
      return { viewUrl, editUrl: `${viewUrl}?k=${key}` };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update board");
      return null;
    } finally {
      setSaving(false);
    }
  }

  /** Save into the signed-in user’s library (requires auth). */
  async function saveBoard() {
    if (!getToken()) {
      const key = ensureEditKey();
      const slug = board.shareSlug;
      const next = slug
        ? `/boards/${slug}?k=${encodeURIComponent(key)}`
        : "/boards";
      window.location.href = `/login?next=${encodeURIComponent(next)}`;
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const key = ensureEditKey();
      const payload = {
        ...boardMeta(items),
        editKey: key,
        shareSlug: board.shareSlug,
      };
      const saved = await api<SavedMoodboard>("/inspo/moodboards", {
        method: "POST",
        body: { payload },
      });
      const url = boardViewUrl(saved.shareSlug);
      setShareUrl(url);
      onBoardUpdate?.({
        ...payload,
        shareSlug: saved.shareSlug,
        editKey: key,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function ensureSaved(): Promise<{
    viewUrl: string;
    editUrl: string;
  } | null> {
    return persistDraft();
  }

  async function copyShare(kind: "view" | "edit" | "client" = "view") {
    const urls = await ensureSaved();
    if (!urls) return;
    const url =
      kind === "edit"
        ? urls.editUrl
        : kind === "client"
          ? `${urls.viewUrl}?view=client`
          : urls.viewUrl;
    await navigator.clipboard.writeText(url);
    setCopied(kind);
    setTimeout(() => setCopied(false), 1500);
  }

  async function saveClientFeedback(text: string) {
    const slug = board.shareSlug;
    if (!slug) throw new Error("Board has no share link yet");
    await api<{ clientFeedback: string }>(
      `/inspo/moodboards/${slug}/feedback`,
      {
        method: "PATCH",
        body: { clientFeedback: text },
        auth: false,
      },
    );
    onBoardUpdate?.({ ...board, clientFeedback: text });
  }

  function exportJson() {
    const blob = new Blob(
      [JSON.stringify({ ...board, layout: items }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `picko-moodboard-${board.aesthetic}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const sorted = [...items].sort((a, b) => a.z - b.z);
  const cropTarget =
    selected?.type === "image" && selected.imageUrl ? selected : null;
  // Zoom out → wider canvas (more room). Zoom in → board shrinks in the view.
  // Keeps aspect-[4/5] height; no arbitrary max-width.
  const canvasWidthPct = 100 / boardZoom;
  const shellWidthPct = Math.max(canvasWidthPct, 100);

  return (
    <section
      className={`picko-rise ${boardFullscreen && isMobile ? "space-y-0" : "space-y-4 md:space-y-6"}`}
    >
      <div
        className={`flex flex-wrap items-end justify-between gap-2 md:gap-4 ${
          boardFullscreen && isMobile ? "hidden" : ""
        }`}
      >
        <div className="min-w-0 max-w-2xl">
          <h2 className="font-display truncate text-xl font-semibold tracking-tight sm:text-3xl md:text-4xl">
            {board.title}
          </h2>
          <p className="mt-1 text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase md:mt-2 md:text-[0.7rem]">
            Aesthetic · {board.aesthetic}
            {clientMode ? " · Client view" : ""}
          </p>
          {board.description && (
            <p className="mt-2 hidden text-sm leading-relaxed text-foreground/80 md:mt-3 md:block">
              {board.description}
            </p>
          )}
        </div>
      </div>

      {clientMode && (
        <ClientFeedbackPanel
          initial={board.clientFeedback || ""}
          onSave={saveClientFeedback}
        />
      )}

      {editable && board.clientFeedback?.trim() && (
        <aside className="rounded-sm border border-foreground/12 bg-[color-mix(in_srgb,var(--mist)_90%,white)] p-3 md:p-4">
          <div className="mb-1 flex items-center gap-2">
            <MessageSquare className="size-4 text-[var(--signal)]" />
            <h2 className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Client feedback
            </h2>
          </div>
          <p className="whitespace-pre-wrap text-sm text-foreground/85">
            {board.clientFeedback}
          </p>
        </aside>
      )}

      {!editable && !clientMode && (
        <div
          className={`flex flex-wrap gap-2 ${boardFullscreen && isMobile ? "hidden" : ""}`}
        >
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            onClick={() => copyShare("view")}
          >
            {copied === "view" ? <Check /> : <Copy />}
            {copied === "view" ? "Copied" : "Copy link"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            onClick={() => exportPng("feed")}
            disabled={!!exporting}
          >
            <ImageDown />
            Feed PNG
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            onClick={exportJson}
          >
            <Download />
            JSON
          </Button>
        </div>
      )}

      {shareUrl && (
        <p
          className={`truncate text-xs text-muted-foreground md:text-sm ${
            boardFullscreen && isMobile ? "hidden" : ""
          }`}
        >
          Share:{" "}
          <a
            href={shareUrl}
            className="picko-underline text-foreground"
          >
            {shareUrl}
          </a>
        </p>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Couldn’t save</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Utils + board stick together; further scroll goes into the board */}
      <div
        ref={stageRef}
        className={
          boardFullscreen
            ? isMobile
              ? "fixed inset-x-0 top-14 bottom-0 z-50 flex flex-col bg-[color-mix(in_srgb,var(--mist)_98%,white)]"
              : "relative flex h-full min-h-full w-full flex-col bg-[color-mix(in_srgb,var(--mist)_98%,white)]"
            : "relative sticky top-14 z-20 -mx-3 flex h-[calc(100dvh-3.5rem)] flex-col border-y border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_96%,transparent)] md:-mx-0 md:border"
        }
      >
        {/* Floating toolbar: bottom dock on mobile, top on desktop */}
        <div
          className={`pointer-events-none absolute z-40 flex flex-col gap-2 transition-[left,right,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isMobile
              ? `bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-2 right-2 items-stretch`
              : utilsVisible
                ? "top-3 right-3 left-3 items-stretch"
                : "top-3 right-3 left-auto items-end"
          }`}
        >
          <motion.div
            layout
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto flex items-center gap-2 rounded-sm border border-foreground/12 bg-[color-mix(in_srgb,var(--mist)_92%,white)]/95 px-2 py-1.5 shadow-[0_8px_28px_-12px_rgba(12,14,18,0.35)] backdrop-blur-md ${
              isMobile
                ? "w-full flex-nowrap justify-between"
                : utilsVisible
                  ? "w-full flex-wrap justify-between"
                  : "w-fit flex-wrap justify-end"
            }`}
          >
          <AnimatePresence initial={false} mode="popLayout">
            {editable && utilsVisible && (
              <motion.div
                key="tool-groups"
                initial={{ opacity: 0, x: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: 10, filter: "blur(4px)" }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className={
                  isMobile
                    ? "moodboard-tool-rail min-w-0 flex-1"
                    : "flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
                }
              >
            <input
              ref={vectorInputRef}
              type="file"
              accept="image/svg+xml,image/png,image/webp"
              className="sr-only"
              onChange={onImportVector}
            />
            <input
              ref={pictureInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={onImportPicture}
            />

              {(
                [
                  ["add", "Add"],
                  ["edit", "Edit"],
                  ["image", "Image"],
                  ["style", "Style"],
                  ["templates", "Templates"],
                  ...(board.references?.length
                    ? ([["refs", "Pin from refs"]] as const)
                    : []),
                  ["share", "Share"],
                ] as const
              ).map(([id, label], i) => (
                <motion.button
                  key={id}
                  type="button"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.04 + i * 0.03,
                    duration: 0.24,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => toggleToolGroup(id)}
                  className={`h-8 shrink-0 border px-3 text-[0.7rem] font-semibold tracking-[0.12em] uppercase transition ${
                    toolGroup === id
                      ? "border-foreground bg-foreground text-background hover:bg-foreground"
                      : "border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_88%,white)] text-foreground/70 hover:border-foreground/40 hover:bg-white hover:text-foreground"
                  }`}
                >
                  {label}
                </motion.button>
              ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex shrink-0 items-center gap-2">
            {editable && (
              <div className="inline-flex items-center border border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_88%,white)]">
                <button
                  type="button"
                  className="flex size-8 items-center justify-center text-foreground/70 hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
                  disabled={!history.canUndo}
                  aria-label="Undo"
                  title="Undo (⌘Z)"
                  onClick={undoLayout}
                >
                  <Undo2 className="size-3.5" />
                </button>
                <button
                  type="button"
                  className="flex size-8 items-center justify-center border-l border-foreground/15 text-foreground/70 hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
                  disabled={!history.canRedo}
                  aria-label="Redo"
                  title="Redo (⌘⇧Z)"
                  onClick={redoLayout}
                >
                  <Redo2 className="size-3.5" />
                </button>
              </div>
            )}
            <div
              className="inline-flex items-center border border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_88%,white)]"
              title="Zoom board · ⌘/Ctrl + scroll"
            >
              <button
                type="button"
                className="flex size-8 items-center justify-center text-foreground/70 hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
                disabled={boardZoom <= ZOOM_MIN}
                aria-label="Zoom out"
                onClick={() => nudgeZoom(-ZOOM_STEP)}
              >
                <Minus className="size-3.5" />
              </button>
              <button
                type="button"
                className="min-w-[3.25rem] border-x border-foreground/15 px-1.5 text-center text-[0.7rem] font-semibold tabular-nums tracking-wide text-foreground/80 hover:bg-foreground/5"
                title="Reset to 100%"
                onClick={() => setBoardZoom(1)}
              >
                {Math.round(boardZoom * 100)}%
              </button>
              <button
                type="button"
                className="flex size-8 items-center justify-center text-foreground/70 hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
                disabled={boardZoom >= ZOOM_MAX}
                aria-label="Zoom in"
                onClick={() => nudgeZoom(ZOOM_STEP)}
              >
                <Plus className="size-3.5" />
              </button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={`h-8 rounded-sm border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_88%,white)] hover:bg-white ${boardFullscreen ? "border-[var(--signal)]" : ""}`}
              onClick={() => void toggleBoardFullscreen()}
              title={
                boardFullscreen ? "Exit fullscreen (Esc)" : "Full window"
              }
            >
              {boardFullscreen ? <Minimize2 /> : <Maximize2 />}
            </Button>
            {editable && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-sm border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_88%,white)] hover:bg-white"
                onClick={() => {
                  setUtilsVisible((v) => {
                    const next = !v;
                    // Always start with groups collapsed — pick Add/Edit/… to reveal tools
                    if (next) setToolGroup(null);
                    else {
                      setToolGroup(null);
                      setEmojisOpen(false);
                      setPendingEmoji(null);
                      setUrlPinOpen(false);
                    }
                    return next;
                  });
                }}
                title={utilsVisible ? "Hide tools" : "Show tools"}
              >
                {utilsVisible ? <PanelLeftClose /> : <PanelLeftOpen />}
                <span className="hidden sm:inline">Tools</span>
              </Button>
            )}
          </div>
          </motion.div>

          <AnimatePresence mode="wait">
          {editable && utilsVisible && toolGroup && (
            <motion.div
              key={toolGroup}
              initial={{ opacity: 0, y: isMobile ? 10 : -10, scale: 0.98, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: isMobile ? 6 : -6, scale: 0.98, filter: "blur(3px)" }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto w-full rounded-sm border border-foreground/12 bg-[color-mix(in_srgb,var(--mist)_92%,white)]/95 px-2 py-1.5 shadow-[0_8px_28px_-12px_rgba(12,14,18,0.35)] backdrop-blur-md [&_button]:bg-[color-mix(in_srgb,var(--paper)_90%,white)] [&_button:hover]:bg-white ${
                isMobile
                  ? "moodboard-tool-rail items-center"
                  : "flex flex-wrap items-center gap-1.5"
              }`}
            >
            {toolGroup === "add" && (
              <>
                <ToolLabel>Place</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={addFrame}
                >
                  <Square />
                  Box
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={addNote}
                  title="Sticky note card"
                >
                  <StickyNote />
                  Note
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={addFreeText}
                  title="Free text overlay on the board"
                >
                  <Type />
                  Text
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => addChecklist("todo")}
                  title="Place a to-do checklist card"
                >
                  <ListTodo />
                  To-do
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => addChecklist("goals")}
                  title="Place a goals checklist card"
                >
                  <ListChecks />
                  Goals
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${emojisOpen || pendingEmoji ? "border-[var(--signal)]" : ""}`}
                  onClick={() => {
                    setEmojisOpen((v) => !v);
                    if (emojisOpen) setPendingEmoji(null);
                    setUrlPinOpen(false);
                    setServicePinOpen(false);
                  }}
                >
                  <span className="text-base leading-none">✨</span>
                  Emoji
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => {
                    setUrlPinOpen(false);
                    setServicePinOpen(false);
                    pictureInputRef.current?.click();
                  }}
                >
                  <ImagePlus />
                  Picture
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${urlPinOpen ? "border-[var(--signal)]" : ""}`}
                  onClick={() => {
                    setUrlPinOpen((v) => !v);
                    setPendingCarousel(null);
                    setServicePinOpen(false);
                    setEmojisOpen(false);
                    setPendingEmoji(null);
                  }}
                  title="Pin from Instagram, product, or image URL"
                >
                  <Link2 />
                  URL
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${servicePinOpen ? "border-[var(--signal)]" : ""}`}
                  onClick={() => {
                    setServicePinOpen((v) => !v);
                    setUrlPinOpen(false);
                    setEmojisOpen(false);
                    setPendingEmoji(null);
                  }}
                  title="Pin a wedding / vendor Instagram as a Service card"
                >
                  <HeartHandshake />
                  Service
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => addSwatch()}
                  title="Place a color brick on the board"
                >
                  <Pipette />
                  Color
                </Button>
              </>
            )}

            {toolGroup === "edit" && (
              <>
                <ToolLabel>History</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={undoLayout}
                  disabled={!history.canUndo}
                  title="Undo (⌘Z)"
                >
                  <Undo2 />
                  Undo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={redoLayout}
                  disabled={!history.canRedo}
                  title="Redo (⌘⇧Z)"
                >
                  <Redo2 />
                  Redo
                </Button>
                <ToolSep />
                <ToolLabel>Select</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={selectAll}
                  disabled={!items.length}
                  title="Select all (⌘A)"
                >
                  <CheckSquare />
                  Select all
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={duplicateSelected}
                  disabled={!selectedIds.length}
                  title="Duplicate (⌘D)"
                >
                  <CopyPlus />
                  Duplicate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={removeSelected}
                  disabled={!selectedIds.length}
                  title="Delete (Backspace)"
                >
                  <Trash2 />
                  Delete
                </Button>
                <ToolSep />
                <ToolLabel>Layer</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={bringForward}
                  disabled={!selectedIds.length}
                  title="Move selection above other items (])"
                >
                  <Layers2 />
                  Bring forward
                </Button>
                <ToolSep />
                <ToolLabel>Transform</ToolLabel>
                {rotateControl}
                <ToolSep />
                <ToolLabel>Ref</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={makeWorkingCopies}
                  disabled={
                    !selectedIds.some((id) => {
                      const i = items.find((x) => x.id === id);
                      return i?.type === "image";
                    })
                  }
                  title="Lock selection as sacred refs and spawn working copies"
                >
                  <CopyPlus />
                  Working copy
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${
                    selected?.isReference ? "border-[var(--signal)]" : ""
                  }`}
                  onClick={toggleReferenceLock}
                  disabled={selected?.type !== "image"}
                  title="Lock / unlock as sacred reference"
                >
                  {selected?.isReference ? <Lock /> : <Unlock />}
                  {selected?.isReference ? "Unlock ref" : "Lock ref"}
                </Button>
              </>
            )}

            {toolGroup === "image" && (
              <>
                <ToolLabel>Edit</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={openCrop}
                  disabled={!cropTarget || !!selected?.isReference}
                  title="Select a picture first"
                >
                  <Crop />
                  Crop
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 min-w-[7.5rem] rounded-sm"
                  onClick={removeBackground}
                  disabled={
                    removingBg ||
                    selected?.type !== "image" ||
                    !selected.imageUrl ||
                    !!selected.isReference
                  }
                  title="Select a picture first — first run downloads a model"
                  aria-busy={removingBg}
                >
                  {removingBg ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Wand2 />
                  )}
                  {removingBg ? removingBgStatus || "Working…" : "Remove BG"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${showOriginal ? "border-[var(--signal)]" : ""}`}
                  onClick={() => setShowOriginal((v) => !v)}
                  disabled={!selected?.originalImageUrl}
                  title="Toggle original before crop / BG remove"
                >
                  Before/after
                </Button>
                <ToolSep />
                <ToolLabel>Fit</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${
                    selected?.type === "image" &&
                    (selected.objectFit ?? "cover") === "cover"
                      ? "border-[var(--signal)]"
                      : ""
                  }`}
                  disabled={selected?.type !== "image"}
                  title="Crop to fill the frame"
                  onClick={() =>
                    selected?.type === "image" &&
                    setObjectFit(selected.id, "cover")
                  }
                >
                  Fill
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${
                    selected?.type === "image" &&
                    selected.objectFit === "contain"
                      ? "border-[var(--signal)]"
                      : ""
                  }`}
                  disabled={selected?.type !== "image"}
                  title="Show the whole image inside the frame"
                  onClick={() =>
                    selected?.type === "image" &&
                    setObjectFit(selected.id, "contain")
                  }
                >
                  Contain
                </Button>
                <ToolSep />
                <ToolLabel>Card</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${
                    selected?.type === "image" &&
                    (selected.cardStyle ?? "plain") === "plain"
                      ? "border-[var(--signal)]"
                      : ""
                  }`}
                  disabled={selected?.type !== "image"}
                  title="Flush image, no frame"
                  onClick={() =>
                    selected?.type === "image" &&
                    setCardStyle(selected.id, "plain")
                  }
                >
                  Plain
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${
                    selected?.type === "image" &&
                    selected.cardStyle === "polaroid"
                      ? "border-[var(--signal)]"
                      : ""
                  }`}
                  disabled={selected?.type !== "image"}
                  title="Polaroid pin — padded frame + caption"
                  onClick={() =>
                    selected?.type === "image" &&
                    setCardStyle(selected.id, "polaroid")
                  }
                >
                  Polaroid
                </Button>
                <ToolSep />
                <ToolLabel>Transform</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={flipSelected}
                  disabled={!canFlip || !!selected?.isReference}
                  title="Flip horizontally"
                >
                  <FlipHorizontal2 />
                  Flip
                </Button>
                {rotateControl}
                <ToolSep />
                <ToolLabel>Trace</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-9 rounded-sm ${
                    selected?.underlay ? "border-[var(--signal)]" : ""
                  }`}
                  onClick={toggleUnderlay}
                  disabled={!selectedIds.length}
                  title="Ghost underlay for tracing"
                >
                  <Eye />
                  Underlay
                </Button>
                {selected?.type === "image" && (
                  <label
                    className="inline-flex h-9 items-center gap-2 border border-foreground/15 px-2 text-[0.7rem] font-medium"
                    title="Pin opacity"
                  >
                    Opacity
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selected.opacity ?? 1}
                      onChange={(e) =>
                        setItemOpacity(selected.id, Number(e.target.value))
                      }
                      className="w-20"
                    />
                  </label>
                )}
                <ToolSep />
                <ToolLabel>Sample</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => void extractColorsFromSelected()}
                  disabled={selected?.type !== "image" || !selected.imageUrl}
                  title="Pull palette bricks from this image"
                >
                  <Pipette />
                  Extract colors
                </Button>
                <ToolSep />
                <ToolLabel>Credit</ToolLabel>
                {selected?.type === "image" ? (
                  <>
                    <Input
                      className="h-9 max-w-[9rem] rounded-sm text-sm"
                      placeholder="Artist name"
                      value={selected.credit || ""}
                      onChange={(e) =>
                        updateImageCredit(selected.id, {
                          credit: e.target.value,
                        })
                      }
                    />
                    <Input
                      className="h-9 max-w-[11rem] rounded-sm text-sm"
                      placeholder="Portfolio URL"
                      value={selected.creditUrl || ""}
                      onChange={(e) =>
                        updateImageCredit(selected.id, {
                          creditUrl: e.target.value,
                        })
                      }
                    />
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Select an image
                  </span>
                )}
              </>
            )}

            {toolGroup === "templates" && (
              <>
                <ToolLabel>Kits</ToolLabel>
                {BUILTIN_BOARD_TEMPLATES.map((t) => (
                  <Button
                    key={t.id}
                    type="button"
                    variant="outline"
                    className="h-9 rounded-sm"
                    onClick={() => applyBoardTemplate(t.id)}
                    title={t.description}
                  >
                    {t.id === "storyboard" ? <Film /> : null}
                    {t.label}
                  </Button>
                ))}
                <ToolSep />
                <ToolLabel>Smart fill</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={fillSelectedSlot}
                  title="Select an image + a slot (frame/service), then fill"
                >
                  <ImagePlus />
                  Fill slot
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={fillEmptySlotsFromSelection}
                  title="Pour selected images (or all) into empty template slots"
                >
                  Auto-fill slots
                </Button>
                <ToolSep />
                <ToolLabel>Yours</ToolLabel>
                {customTemplates.length === 0 && !savingTemplate && (
                  <span className="text-xs text-muted-foreground">
                    None saved yet
                  </span>
                )}
                {customTemplates.map((t) => (
                  <div key={t.id} className="inline-flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 rounded-sm"
                      onClick={() => applyBoardTemplate(t.id)}
                      title={t.description}
                    >
                      {t.label}
                    </Button>
                    <button
                      type="button"
                      className="flex size-8 items-center justify-center border border-foreground/15 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                      title={`Delete “${t.label}”`}
                      onClick={() => removeCustomTemplate(t.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
                {savingTemplate ? (
                  <div className="inline-flex flex-wrap items-center gap-1.5">
                    <Input
                      className="h-9 w-36 rounded-sm text-sm"
                      placeholder="Template name"
                      value={templateNameDraft}
                      autoFocus
                      onChange={(e) => setTemplateNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          saveCurrentAsTemplate();
                        }
                        if (e.key === "Escape") {
                          setSavingTemplate(false);
                          setTemplateNameDraft("");
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 rounded-sm"
                      onClick={saveCurrentAsTemplate}
                      disabled={!items.length}
                    >
                      Save
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 rounded-sm"
                      onClick={() => {
                        setSavingTemplate(false);
                        setTemplateNameDraft("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 rounded-sm"
                    onClick={() => {
                      setSavingTemplate(true);
                      setTemplateNameDraft(board.title?.trim() || "My template");
                    }}
                    disabled={!items.length}
                    title="Save the current board layout as a reusable kit"
                  >
                    <Plus />
                    Save as template
                  </Button>
                )}
              </>
            )}

            {toolGroup === "style" && (
              <>
                  <ToolLabel>
                    <span className="inline-flex items-center gap-1">
                      <LayoutGrid className="size-3.5" />
                      Layout
                    </span>
                  </ToolLabel>
                  {AUTO_LAYOUT_OPTIONS.map((opt) => (
                    <Button
                      key={opt.id}
                      type="button"
                      variant="outline"
                      className={`h-9 rounded-sm ${
                        board.density === opt.id
                          ? "border-[var(--signal)]"
                          : ""
                      }`}
                      title={opt.hint}
                      onClick={() => runAutoLayout(opt.id)}
                      disabled={!items.some((i) => i.type === "image")}
                    >
                      {opt.label}
                    </Button>
                  ))}
                  <ToolSep />
                  <ToolLabel>Mood</ToolLabel>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 rounded-sm"
                    onClick={() => void runMoodSync()}
                    disabled={
                      syncingMood ||
                      !items.some((i) => i.type === "image" && i.imageUrl)
                    }
                    title="Pull palette + fonts from cover (or selected) image"
                  >
                    {syncingMood ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Wand2 />
                    )}
                    {syncingMood ? "Syncing…" : "Sync from image"}
                  </Button>
                  <ToolSep />
                  <ToolLabel>
                    <span className="inline-flex items-center gap-1">
                      <Pipette className="size-3.5" />
                      {selected?.type === "swatch"
                        ? "Brick"
                        : selected?.type === "checklist" ||
                            selected?.type === "service"
                          ? "Background"
                          : canRecolor(selected)
                            ? "Recolor"
                            : "Colors"}
                    </span>
                  </ToolLabel>
                  {selected?.type !== "swatch" && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-8 rounded-sm"
                      onClick={() => addSwatch()}
                      title="Add a color brick to the board"
                    >
                      + Brick
                    </Button>
                  )}
                  {selected?.type === "swatch" && (
                    <label
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-foreground/15 px-2 text-[0.7rem] font-medium"
                      title="Change brick color"
                    >
                      <span
                        className="size-4 border border-foreground/20"
                        style={{
                          backgroundColor: selected.color || pickerColor,
                        }}
                      />
                      Edit
                      <input
                        type="color"
                        value={selected.color || pickerColor}
                        onChange={(e) => {
                          const hex = e.target.value.toUpperCase();
                          setPickerColor(hex);
                          updateSwatch(selected.id, { color: hex });
                        }}
                        className="sr-only"
                      />
                    </label>
                  )}
                  {palette.map((c) => (
                    <button
                      key={c}
                      type="button"
                      title={
                        selected?.type === "swatch"
                          ? `Set brick to ${c}`
                          : selected?.type === "checklist" ||
                              selected?.type === "service"
                            ? `Background ${c}`
                            : canRecolor(selected)
                              ? `Apply ${c} to selected`
                              : `Add brick ${c}`
                      }
                      onClick={() => applyColor(c)}
                      className={`size-7 border transition hover:scale-110 ${
                        selected &&
                        (selected.color?.toUpperCase() === c ||
                          selected.bg?.toUpperCase() === c ||
                          selected.stroke?.toUpperCase() === c)
                          ? "border-[var(--signal)] ring-2 ring-[var(--signal)]/40"
                          : "border-foreground/15"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <label
                    className="inline-flex h-7 cursor-pointer items-center gap-1.5 border border-foreground/15 px-2 text-[0.7rem] font-medium"
                    title={
                      selected?.type === "swatch"
                        ? "Pick a custom brick color"
                        : "Pick any color"
                    }
                  >
                    <span
                      className="size-4 border border-foreground/20"
                      style={{ backgroundColor: pickerColor }}
                    />
                    +
                    <input
                      type="color"
                      value={pickerColor}
                      onChange={onCustomColor}
                      className="sr-only"
                    />
                  </label>
                  <ToolSep />
                  <ToolLabel>Presets</ToolLabel>
                  {AESTHETIC_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => runPreset(p.id)}
                      className="h-8 border border-foreground/15 px-2.5 text-sm hover:border-foreground/40"
                    >
                      {p.label}
                    </button>
                  ))}
                {selected?.type === "text" && (
                  <>
                    <ToolSep />
                    <ToolLabel>Font</ToolLabel>
                    {MOODBOARD_FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => applyFont(f.family)}
                        className={`h-8 border px-2.5 text-sm transition ${
                          selected.fontFamily === f.family
                            ? "border-[var(--signal)] text-foreground"
                            : "border-foreground/15 text-muted-foreground hover:border-foreground/40"
                        }`}
                        style={{ fontFamily: f.family }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </>
                )}
              </>
            )}

            {toolGroup === "share" && (
              <>
                <ToolLabel>Board</ToolLabel>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => void saveBoard()}
                  disabled={saving}
                  title={
                    getToken()
                      ? "Save to your boards library"
                      : "Sign in to save this board"
                  }
                >
                  {saving ? <Loader2 className="animate-spin" /> : <Share2 />}
                  {getToken()
                    ? isMobile
                      ? "Save"
                      : "Save to library"
                    : isMobile
                      ? "Sign in"
                      : "Sign in to save"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => copyShare("view")}
                >
                  {copied === "view" ? <Check /> : <Copy />}
                  {copied === "view"
                    ? "Copied"
                    : isMobile
                      ? "View"
                      : "View link"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => copyShare("edit")}
                >
                  {copied === "edit" ? <Check /> : <Copy />}
                  {copied === "edit"
                    ? "Copied"
                    : isMobile
                      ? "Edit"
                      : "Edit link"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => void copyShare("client")}
                  title="Client can leave feedback — tools stay locked"
                >
                  {copied === "client" ? <Check /> : <MessageSquare />}
                  {copied === "client"
                    ? "Copied"
                    : isMobile
                      ? "Client"
                      : "Client link"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={exportCredits}
                  title="Download artist credits as text"
                >
                  <Download />
                  Credits
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={exportJson}
                >
                  <Download />
                  JSON
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => exportPng("feed")}
                  disabled={!!exporting}
                >
                  {exporting === "feed" ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <ImageDown />
                  )}
                  Feed PNG
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => exportPng("story")}
                  disabled={!!exporting}
                >
                  {exporting === "story" ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <ImageDown />
                  )}
                  Story PNG
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => void exportMotion()}
                  disabled={!!exporting}
                >
                  {exporting === "motion" ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Clapperboard />
                  )}
                  {isMobile ? "Motion" : "Generate motion"}
                  {!isPro && (
                    <span className="text-[0.65rem] font-semibold opacity-70">
                      Pro
                    </span>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-sm"
                  onClick={() => {
                    if (!isPro) {
                      setPricingOpen(true);
                      return;
                    }
                    setPresentationNote(
                      "Presentation generation is next — Pro is unlocked for this account.",
                    );
                  }}
                >
                  <Presentation />
                  {isMobile ? "Present" : "Generate presentation"}
                  {!isPro && (
                    <span className="text-[0.65rem] font-semibold opacity-70">
                      Pro
                    </span>
                  )}
                </Button>
                {presentationNote && (
                  <p className="text-xs text-muted-foreground">
                    {presentationNote}
                  </p>
                )}
              </>
            )}

            {toolGroup === "refs" && (
              <>
                <ToolLabel>Click to pin</ToolLabel>
                {board.references?.map((r, i) => (
                <button
                  key={`${r.imageUrl}-${i}`}
                  type="button"
                  title={r.title || "Pin to board"}
                  onClick={() => pinImage(r.imageUrl, r.title || "Reference")}
                  className="size-10 shrink-0 overflow-hidden border border-foreground/15 hover:border-foreground/40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mediaDisplayUrl(r.imageUrl)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
              </>
            )}

            {toolGroup === "add" && emojisOpen && (
              <>
                <span className="basis-full h-0 w-full" />
                {MOODBOARD_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    title={`Place ${emoji} — then click the board`}
                    onClick={() => pickEmoji(emoji)}
                    className={`flex size-10 items-center justify-center border text-xl hover:border-foreground/40 ${
                      pendingEmoji === emoji
                        ? "border-[var(--signal)]"
                        : "border-foreground/15"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
                <button
                  type="button"
                  title="Import SVG or icon"
                  onClick={() => vectorInputRef.current?.click()}
                  className="flex size-10 items-center justify-center border border-dashed border-foreground/25 text-lg text-muted-foreground hover:border-foreground/50 hover:text-foreground"
                >
                  <Plus className="size-4" />
                </button>
              </>
            )}

            {toolGroup === "add" && urlPinOpen && (
              <>
                <span className="basis-full h-0 w-full" />
                {!pendingCarousel && (
                  <form
                    className="flex w-full max-w-md flex-wrap items-center gap-1.5 sm:flex-nowrap"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void pinFromUrl(pinUrlDraft);
                    }}
                  >
                    <Input
                      value={pinUrlDraft}
                      onChange={(e) => setPinUrlDraft(e.target.value)}
                      placeholder="Paste Instagram, product, or image URL"
                      className="h-9 min-w-0 flex-1 rounded-sm border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_92%,white)]"
                      disabled={pinningUrl}
                      autoFocus
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      className="h-9 shrink-0 rounded-sm"
                      disabled={pinningUrl || !pinUrlDraft.trim()}
                    >
                      {pinningUrl ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Link2 />
                      )}
                      Pin
                    </Button>
                  </form>
                )}
                {pendingCarousel && (
                  <div className="flex w-full max-w-xl flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[0.7rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        Pick slides · {pendingCarousel.selected.length} selected
                      </p>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-8 rounded-sm text-xs"
                          onClick={() =>
                            setPendingCarousel((p) =>
                              p ? { ...p, selected: [...p.slides] } : p,
                            )
                          }
                        >
                          All
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-8 rounded-sm text-xs"
                          onClick={() => setPendingCarousel(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-8 rounded-sm text-xs border-[var(--signal)]"
                          onClick={confirmCarouselPins}
                          disabled={!pendingCarousel.selected.length}
                        >
                          <Plus className="size-3.5" />
                          Pin {pendingCarousel.selected.length}
                        </Button>
                      </div>
                    </div>
                    <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1">
                      {pendingCarousel.slides.map((src, i) => {
                        const active = pendingCarousel.selected.includes(src);
                        const order = pendingCarousel.selected.indexOf(src);
                        return (
                          <button
                            key={`${src}-${i}`}
                            type="button"
                            title={`Slide ${i + 1}`}
                            aria-pressed={active}
                            onClick={() => toggleCarouselSlide(src)}
                            className={`relative size-14 shrink-0 overflow-hidden border ${
                              active
                                ? "border-[var(--signal)] ring-2 ring-[var(--signal)]/40"
                                : "border-foreground/15 hover:border-foreground/40"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={mediaDisplayUrl(src)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                            {active && (
                              <span className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center bg-[var(--signal)] text-[0.55rem] font-bold text-white">
                                {order + 1}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {toolGroup === "add" && servicePinOpen && (
              <>
                <span className="basis-full h-0 w-full" />
                <form
                  className="flex w-full max-w-xl flex-wrap items-center gap-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (serviceUrlDraft.trim()) {
                      void pinServiceFromUrl(serviceUrlDraft);
                    } else {
                      addEmptyService(serviceCategoryDraft);
                    }
                  }}
                >
                  <select
                    value={serviceCategoryDraft}
                    onChange={(e) =>
                      setServiceCategoryDraft(
                        e.target.value as ServiceCategory,
                      )
                    }
                    className="h-9 rounded-sm border border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_92%,white)] px-2 text-sm"
                    aria-label="Service category"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <Input
                    value={serviceUrlDraft}
                    onChange={(e) => setServiceUrlDraft(e.target.value)}
                    placeholder="@handle or Instagram URL"
                    className="h-9 min-w-0 flex-1 rounded-sm border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_92%,white)]"
                    disabled={pinningService}
                    autoFocus
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    className="h-9 shrink-0 rounded-sm"
                    disabled={pinningService}
                  >
                    {pinningService ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <HeartHandshake />
                    )}
                    {serviceUrlDraft.trim() ? "Pin" : "Blank"}
                  </Button>
                </form>
              </>
            )}

            {toolGroup === "add" && pendingEmoji && (
              <p className="basis-full text-[0.75rem] text-[var(--signal)]">
                Click anywhere on the board to place {pendingEmoji}
              </p>
            )}
            </motion.div>
          )}
          </AnimatePresence>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            ref={boardScrollRef}
            className={`h-full overflow-auto overscroll-x-contain touch-pan-y ${
              isMobile && editable && utilsVisible ? "pb-32" : isMobile ? "pb-16" : ""
            }`}
          >
            <div
              className="flex min-h-full min-w-full justify-center"
              style={{ width: `${shellWidthPct}%` }}
            >
            <div
              ref={boardRef}
              className={`relative aspect-[4/5] border shrink-0 select-none touch-pan-y ${
                pendingEmoji ? "cursor-crosshair" : ""
              }`}
              style={{
                width:
                  canvasWidthPct >= 100 ? "100%" : `${canvasWidthPct}%`,
                background: board.palette?.[0]
                  ? `linear-gradient(160deg, color-mix(in srgb, ${board.palette[0]} 16%, #e9ebf0), #dfe3ea 45%, #e6e8ed)`
                  : "linear-gradient(160deg,#e9ebf0,#dfe3ea_40%,#e6e8ed)",
              }}
              onPointerDown={onBoardPointerDown}
              onDragOver={(e) => {
                if (!editable) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
              }}
              onDrop={(e) => {
                if (!editable) return;
                e.preventDefault();
                const url =
                  e.dataTransfer.getData("text/uri-list") ||
                  e.dataTransfer.getData("text/plain");
                if (url && /^https?:|^data:|^\/inspo\//.test(url.trim())) {
                  pinImage(url.trim(), "Dropped");
                }
              }}
            >
              {sorted.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const stroke = item.stroke || item.color || "#0C0E12";
                const iconSrc =
                  item.type === "icon" &&
                  isIconAsset(item.icon, item.imageUrl)
                    ? item.imageUrl || item.icon || null
                    : null;
                const emoji =
                  item.type === "icon" && item.icon && !iconSrc
                    ? item.icon
                    : null;
                const fit =
                  item.objectFit === "contain" ? "contain" : "cover";
                const decorative = isDecorativeItem(item);
                const immobile = isImmobileItem(item);
                const pinOpacity =
                  typeof item.opacity === "number" ? item.opacity : 1;

                return (
                  <div
                    key={item.id}
                    data-item-id={item.id}
                    className={`absolute ${
                      item.type === "line" ||
                      item.type === "arrow" ||
                      (item.type === "text" && !isNoteCard(item))
                        ? "overflow-visible"
                        : "overflow-hidden"
                    } ${
                      isSelected && editable && !decorative
                        ? item.isReference
                          ? "outline outline-1 outline-dashed outline-[var(--signal)] outline-offset-0"
                          : "outline outline-1 outline-[var(--signal)] outline-offset-0"
                        : ""
                    } ${
                      item.type === "frame" ||
                      item.type === "line" ||
                      item.type === "arrow" ||
                      (item.type === "text" && !isNoteCard(item))
                        ? ""
                        : item.type === "image" && item.cardStyle === "polaroid"
                          ? "shadow-[0_2px_0_rgba(12,14,18,0.08)]"
                          : "shadow-[0_1px_0_rgba(12,14,18,0.06)]"
                    } ${decorative ? "pointer-events-none" : ""} ${
                      /* Claim the gesture on pieces so board/page scroll doesn't steal drags */
                      editable && !decorative && !immobile ? "touch-none" : ""
                    }`}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      width: `${item.w}%`,
                      height: `${item.h}%`,
                      zIndex: item.z,
                      opacity: pinOpacity < 1 ? pinOpacity : undefined,
                      transform: item.rotate
                        ? `rotate(${item.rotate}deg)`
                        : undefined,
                      cursor: decorative
                        ? undefined
                        : pendingEmoji
                          ? "crosshair"
                          : editable
                            ? immobile
                              ? "default"
                              : cursorForEdge(isSelected ? hoverEdge : null)
                            : "default",
                      background:
                        item.type === "frame"
                          ? item.zone ||
                              item.serviceSlot ||
                              item.sequenceIndex
                            ? "transparent"
                            : item.bg || item.color || "#F3F4F7"
                          : item.type === "swatch"
                            ? item.color
                            : item.type === "checklist" ||
                                item.type === "service" ||
                                (item.type === "text" && isNoteCard(item))
                              ? item.bg || "#F3F4F7"
                              : item.type === "text"
                                ? "transparent"
                                : item.type === "line" ||
                                    item.type === "arrow" ||
                                    item.type === "icon"
                                  ? "transparent"
                                  : item.type === "image" &&
                                      item.cardStyle === "polaroid"
                                    ? item.bg || "#F7F6F2"
                                    : item.type === "image" &&
                                        fit === "contain"
                                      ? "#e9ebf0"
                                      : undefined,
                      border:
                        item.type === "frame" &&
                        (item.zone ||
                          item.serviceSlot ||
                          item.sequenceIndex)
                          ? "1px dashed color-mix(in srgb, var(--foreground) 28%, transparent)"
                          : undefined,
                    }}
                    onPointerDown={
                      decorative
                        ? undefined
                        : (e) => onItemPointerDown(e, item)
                    }
                    onPointerMove={
                      decorative
                        ? undefined
                        : (e) => onItemPointerMove(e, item)
                    }
                    onPointerUp={decorative ? undefined : onItemPointerUp}
                    onPointerCancel={decorative ? undefined : onItemPointerUp}
                  >
                    {item.type === "image" && item.imageUrl && (
                      item.cardStyle === "polaroid" ? (
                        <div className="absolute inset-0 flex flex-col bg-[inherit] px-[7%] pt-[7%]">
                          <div className="relative min-h-0 flex-1 overflow-hidden bg-[#e9ebf0]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={mediaDisplayUrl(
                                showOriginal &&
                                  isSelected &&
                                  item.originalImageUrl
                                  ? item.originalImageUrl
                                  : item.imageUrl,
                              )}
                              alt={item.label || ""}
                              className={`pointer-events-none h-full w-full ${
                                fit === "contain"
                                  ? "object-contain"
                                  : "object-cover"
                              }`}
                              style={{
                                transform: item.flipX
                                  ? "scaleX(-1)"
                                  : undefined,
                              }}
                              draggable={false}
                            />
                          </div>
                          <div
                            className="flex shrink-0 items-center px-0.5 py-[9%]"
                            onPointerDown={(ev) => {
                              if (editable && !immobile) ev.stopPropagation();
                            }}
                          >
                            {editable && !immobile ? (
                              <input
                                className="w-full bg-transparent text-[0.65rem] tracking-[0.08em] text-foreground/70 outline-none placeholder:text-foreground/35"
                                value={item.label || ""}
                                placeholder="Caption…"
                                onChange={(ev) =>
                                  updateImageLabel(item.id, ev.target.value)
                                }
                              />
                            ) : (
                              <p className="w-full truncate text-[0.65rem] tracking-[0.08em] text-foreground/70">
                                {item.label || "ref"}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="pointer-events-none absolute inset-0 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={mediaDisplayUrl(
                              showOriginal &&
                                isSelected &&
                                item.originalImageUrl
                                ? item.originalImageUrl
                                : item.imageUrl,
                            )}
                            alt={item.label || ""}
                            className={`h-full w-full ${
                              fit === "contain"
                                ? "object-contain"
                                : "object-cover"
                            }`}
                            style={{
                              transform: item.flipX
                                ? "scaleX(-1)"
                                : undefined,
                            }}
                            draggable={false}
                          />
                        </div>
                      )
                    )}
                    {item.isReference && (
                      <span className="pointer-events-none absolute left-1.5 top-1.5 z-30 inline-flex items-center gap-0.5 rounded-[2px] bg-[color-mix(in_srgb,var(--mist)_90%,white)] px-1 py-0.5 text-[0.55rem] font-semibold tracking-[0.12em] text-foreground/70 uppercase">
                        <Lock className="size-2.5" />
                        Ref
                      </span>
                    )}
                    {item.credit && item.type === "image" && (
                      <span className="pointer-events-none absolute right-1.5 bottom-1.5 z-30 max-w-[80%] truncate rounded-[2px] bg-black/45 px-1.5 py-0.5 text-[0.55rem] text-white/90">
                        {item.credit}
                      </span>
                    )}
                    {editable &&
                      !decorative &&
                      !immobile &&
                      !pendingEmoji &&
                      item.type !== "line" &&
                      item.type !== "arrow" &&
                      edgeHitZones(isMobile).filter(
                        // Note cards / checklists use a top drag bar — skip all north edges
                        ({ edge }) =>
                          !(
                            (edge === "n" ||
                              edge === "nw" ||
                              edge === "ne") &&
                            (item.type === "checklist" ||
                              item.type === "service" ||
                              (item.type === "text" && isNoteCard(item)))
                          ),
                      ).map(({ edge, className }) => (
                        <div
                          key={edge}
                          role="presentation"
                          className={`absolute z-20 touch-none ${className}`}
                          onPointerDown={(e) =>
                            onEdgeHitPointerDown(e, item, edge)
                          }
                        />
                      ))}
                    {fitChooserId === item.id &&
                      item.type === "image" &&
                      editable &&
                      !immobile && (
                        <div
                          className="absolute bottom-2 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 border border-foreground/15 bg-background/35 px-1.5 py-1 backdrop-blur-md"
                          onPointerDown={(ev) => ev.stopPropagation()}
                        >
                          <span className="px-1 text-[0.6rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            Fit
                          </span>
                          <button
                            type="button"
                            className={`h-7 px-2 text-[0.7rem] font-medium ${
                              fit === "cover"
                                ? "bg-foreground text-background"
                                : "border border-foreground/15 hover:border-foreground/40"
                            }`}
                            onClick={() => setObjectFit(item.id, "cover")}
                          >
                            Fill
                          </button>
                          <button
                            type="button"
                            className={`h-7 px-2 text-[0.7rem] font-medium ${
                              fit === "contain"
                                ? "bg-foreground text-background"
                                : "border border-foreground/15 hover:border-foreground/40"
                            }`}
                            onClick={() => setObjectFit(item.id, "contain")}
                          >
                            Contain
                          </button>
                        </div>
                      )}
                    {item.type === "frame" &&
                      (item.zone ||
                        item.serviceSlot ||
                        item.sequenceIndex) &&
                      item.label && (
                      <p className="pointer-events-none absolute left-2 top-2 rounded-[2px] bg-[color-mix(in_srgb,var(--mist)_88%,transparent)] px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-[0.14em] text-foreground/55 uppercase">
                        {item.sequenceIndex
                          ? `Frame ${item.label}`
                          : item.label}
                      </p>
                    )}
                    {item.type === "swatch" && (
                      <div
                        className={`absolute inset-x-0 bottom-0 flex items-center gap-1 bg-black/50 px-1.5 py-1 ${
                          editable && isSelected
                            ? ""
                            : "pointer-events-none"
                        }`}
                        onPointerDown={
                          editable && isSelected
                            ? (ev) =>
                                stopEditZonePointer(ev, () =>
                                  setSelectedIds([item.id]),
                                )
                            : undefined
                        }
                      >
                        {editable && isSelected ? (
                          <>
                            <label
                              className="relative size-4 shrink-0 cursor-pointer overflow-hidden border border-white/40"
                              title="Change color"
                            >
                              <span
                                className="absolute inset-0"
                                style={{
                                  backgroundColor: item.color || "#000",
                                }}
                              />
                              <input
                                type="color"
                                value={item.color || "#000000"}
                                className="absolute inset-0 cursor-pointer opacity-0"
                                onChange={(e) => {
                                  const hex = e.target.value.toUpperCase();
                                  setPickerColor(hex);
                                  updateSwatch(item.id, { color: hex });
                                }}
                              />
                            </label>
                            <input
                              className="min-w-0 flex-1 bg-transparent text-[0.65rem] text-white outline-none placeholder:text-white/45"
                              value={item.label || ""}
                              placeholder={item.color || "Hex"}
                              onChange={(e) =>
                                updateSwatch(item.id, {
                                  label: e.target.value,
                                })
                              }
                            />
                          </>
                        ) : (
                          <span className="truncate text-[0.65rem] text-white">
                            {item.label || item.color}
                          </span>
                        )}
                      </div>
                    )}
                    {item.type === "text" && isNoteCard(item) && (
                      <div
                        className="flex h-full min-h-0 flex-col"
                        style={{
                          fontFamily:
                            item.fontFamily || MOODBOARD_FONTS[0].family,
                          color: item.color || "#0C0E12",
                        }}
                      >
                        {editable ? (
                          <CardDragBar
                            label={item.label || ""}
                            onLabelChange={(value) =>
                              updateTextLabel(item.id, value)
                            }
                            onMoveStart={(e) => {
                              const root = (
                                e.currentTarget as HTMLElement
                              ).closest("[data-item-id]") as HTMLElement | null;
                              if (!root) return;
                              beginItemInteraction(e, item, null, root);
                            }}
                          />
                        ) : (
                          item.label && (
                            <p className="shrink-0 px-2 pt-2 text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase md:px-3 md:pt-3">
                              {item.label}
                            </p>
                          )
                        )}
                        <div
                          className="flex min-h-0 flex-1 flex-col px-2 py-2 md:px-3 md:py-3"
                          onPointerDown={
                            editable
                              ? (ev) =>
                                  stopEditZonePointer(ev, () =>
                                    setSelectedIds([item.id]),
                                  )
                              : undefined
                          }
                        >
                          {editable ? (
                            <textarea
                              className="min-h-0 flex-1 resize-none bg-transparent text-sm leading-snug outline-none"
                              value={item.text || ""}
                              onChange={(ev) =>
                                updateText(item.id, ev.target.value)
                              }
                              style={{
                                fontFamily:
                                  item.fontFamily || MOODBOARD_FONTS[0].family,
                              }}
                            />
                          ) : (
                            <p className="text-sm leading-snug">{item.text}</p>
                          )}
                        </div>
                      </div>
                    )}
                    {item.type === "text" && !isNoteCard(item) && (
                      <div
                        className="relative flex h-full min-h-0 flex-col"
                        style={{
                          fontFamily:
                            item.fontFamily || MOODBOARD_FONTS[0].family,
                          color: item.color || "#0C0E12",
                        }}
                      >
                        {editable && isSelected && (
                          <button
                            type="button"
                            title="Drag to move"
                            className="absolute -left-1 top-1/2 z-30 flex size-7 -translate-x-full -translate-y-1/2 cursor-grab items-center justify-center touch-none text-foreground/45 hover:text-foreground active:cursor-grabbing"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              const root = (
                                e.currentTarget as HTMLElement
                              ).closest(
                                "[data-item-id]",
                              ) as HTMLElement | null;
                              if (!root) return;
                              beginItemInteraction(e, item, null, root);
                            }}
                          >
                            <GripVertical className="size-3.5" />
                          </button>
                        )}
                        <div
                          className="flex min-h-0 flex-1 flex-col"
                          onPointerDown={
                            editable
                              ? (ev) =>
                                  stopEditZonePointer(ev, () =>
                                    setSelectedIds([item.id]),
                                  )
                              : undefined
                          }
                        >
                          {editable ? (
                            <textarea
                              className="min-h-0 flex-1 resize-none bg-transparent text-base leading-tight font-medium outline-none md:text-lg"
                              value={item.text || ""}
                              placeholder="Type…"
                              onChange={(ev) =>
                                updateText(item.id, ev.target.value)
                              }
                              style={{
                                fontFamily:
                                  item.fontFamily || MOODBOARD_FONTS[0].family,
                              }}
                            />
                          ) : (
                            <p className="text-base leading-tight font-medium md:text-lg">
                              {item.text}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {item.type === "checklist" && (
                      <div
                        className="flex h-full min-h-0 flex-col"
                        style={{ color: item.color || "#0C0E12" }}
                      >
                        {editable ? (
                          <CardDragBar
                            label={
                              item.listKind === "goals" ? "Goals" : "To-do"
                            }
                            onMoveStart={(e) => {
                              const root = (
                                e.currentTarget as HTMLElement
                              ).closest("[data-item-id]") as HTMLElement | null;
                              if (!root) return;
                              beginItemInteraction(e, item, null, root);
                            }}
                          />
                        ) : (
                          <div className="flex shrink-0 items-center justify-between gap-2 px-2 pt-2 md:px-3 md:pt-3">
                            <p className="text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                              {item.label ||
                                (item.listKind === "goals"
                                  ? "Goals"
                                  : "To-do")}
                            </p>
                            <span className="text-[0.6rem] tabular-nums text-muted-foreground">
                              {
                                (item.checklistItems ?? []).filter(
                                  (l) => l.done,
                                ).length
                              }
                              /{(item.checklistItems ?? []).length}
                            </span>
                          </div>
                        )}
                        <div
                          className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-auto px-2 py-2 md:px-3 md:py-3"
                          onPointerDown={
                            editable
                              ? (ev) =>
                                  stopEditZonePointer(ev, () =>
                                    setSelectedIds([item.id]),
                                  )
                              : undefined
                          }
                        >
                          {editable && (
                            <div className="flex items-center justify-between gap-2">
                              <input
                                className="min-w-0 flex-1 bg-transparent text-[0.65rem] font-semibold tracking-[0.08em] text-foreground/80 outline-none placeholder:text-foreground/35"
                                value={item.label || ""}
                                placeholder="Title…"
                                onChange={(ev) =>
                                  updateChecklistLabel(
                                    item.id,
                                    ev.target.value,
                                  )
                                }
                              />
                              <span className="shrink-0 text-[0.6rem] tabular-nums text-muted-foreground">
                                {
                                  (item.checklistItems ?? []).filter(
                                    (l) => l.done,
                                  ).length
                                }
                                /{(item.checklistItems ?? []).length}
                              </span>
                            </div>
                          )}
                          <ul className="flex min-h-0 flex-1 flex-col gap-1.5">
                            {(item.checklistItems ?? []).map((line) => (
                              <li
                                key={line.id}
                                className="flex items-start gap-2"
                              >
                                <button
                                  type="button"
                                  className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center border ${
                                    line.done
                                      ? "border-[var(--signal)] bg-[var(--signal)] text-white"
                                      : "border-foreground/30"
                                  }`}
                                  aria-label={
                                    line.done
                                      ? "Mark incomplete"
                                      : "Mark done"
                                  }
                                  disabled={!editable}
                                  onClick={() =>
                                    patchChecklist(item.id, (lines) =>
                                      lines.map((l) =>
                                        l.id === line.id
                                          ? { ...l, done: !l.done }
                                          : l,
                                      ),
                                    )
                                  }
                                >
                                  {line.done ? (
                                    <Check
                                      className="size-2.5"
                                      strokeWidth={3}
                                    />
                                  ) : null}
                                </button>
                                {editable ? (
                                  <input
                                    className={`min-w-0 flex-1 bg-transparent text-sm leading-snug outline-none ${
                                      line.done
                                        ? "text-muted-foreground line-through"
                                        : ""
                                    }`}
                                    value={line.text}
                                    placeholder="Add a line…"
                                    onChange={(ev) => {
                                      const text = ev.target.value;
                                      patchChecklist(item.id, (lines) =>
                                        lines.map((l) =>
                                          l.id === line.id
                                            ? { ...l, text }
                                            : l,
                                        ),
                                      );
                                    }}
                                    onKeyDown={(ev) => {
                                      if (
                                        ev.key === "Enter" &&
                                        !ev.shiftKey
                                      ) {
                                        ev.preventDefault();
                                        patchChecklist(item.id, (lines) => [
                                          ...lines,
                                          newChecklistLine(""),
                                        ]);
                                      }
                                    }}
                                  />
                                ) : (
                                  <p
                                    className={`min-w-0 flex-1 text-sm leading-snug ${
                                      line.done
                                        ? "text-muted-foreground line-through"
                                        : ""
                                    }`}
                                  >
                                    {line.text}
                                  </p>
                                )}
                                {editable &&
                                  (item.checklistItems?.length ?? 0) > 1 && (
                                    <button
                                      type="button"
                                      className="mt-0.5 text-muted-foreground/50 hover:text-foreground"
                                      aria-label="Remove line"
                                      onClick={() =>
                                        patchChecklist(item.id, (lines) =>
                                          lines.filter(
                                            (l) => l.id !== line.id,
                                          ),
                                        )
                                      }
                                    >
                                      <Minus className="size-3" />
                                    </button>
                                  )}
                              </li>
                            ))}
                          </ul>
                          {editable && (
                            <button
                              type="button"
                              className="mt-auto self-start text-[0.65rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase hover:text-foreground"
                              onClick={() =>
                                patchChecklist(item.id, (lines) => [
                                  ...lines,
                                  newChecklistLine(""),
                                ])
                              }
                            >
                              + Line
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    {item.type === "service" && (
                      <div
                        className="flex h-full min-h-0 flex-col"
                        style={{ color: item.color || "#0C0E12" }}
                      >
                        {editable ? (
                          <CardDragBar
                            label={
                              serviceCategoryLabel(item.serviceCategory) ||
                              "Service"
                            }
                            onMoveStart={(e) => {
                              const root = (
                                e.currentTarget as HTMLElement
                              ).closest(
                                "[data-item-id]",
                              ) as HTMLElement | null;
                              if (!root) return;
                              beginItemInteraction(e, item, null, root);
                            }}
                          />
                        ) : (
                          <p className="shrink-0 px-2 pt-2 text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase md:px-3 md:pt-3">
                            {serviceCategoryLabel(item.serviceCategory) ||
                              item.label ||
                              "Service"}
                          </p>
                        )}
                        <div
                          className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto px-2 pb-2 md:px-3 md:pb-3"
                          onPointerDown={
                            editable
                              ? (ev) =>
                                  stopEditZonePointer(ev, () =>
                                    setSelectedIds([item.id]),
                                  )
                              : undefined
                          }
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="relative size-12 shrink-0 overflow-hidden border border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_70%,white)]">
                              {item.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={mediaDisplayUrl(item.imageUrl)}
                                  alt=""
                                  className="h-full w-full object-cover"
                                  draggable={false}
                                />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center text-sm font-semibold tracking-wide text-foreground/40">
                                  {(
                                    item.serviceHandle ||
                                    item.label ||
                                    "?"
                                  )
                                    .replace(/^@/, "")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              {editable ? (
                                <>
                                  <select
                                    value={item.serviceCategory || "other"}
                                    onChange={(e) =>
                                      updateService(item.id, {
                                        serviceCategory: e.target
                                          .value as ServiceCategory,
                                      })
                                    }
                                    className="h-6 w-full max-w-full rounded-sm border border-foreground/10 bg-transparent px-1 text-[0.65rem] font-semibold tracking-[0.08em] uppercase"
                                  >
                                    {SERVICE_CATEGORIES.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.label}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-foreground/35"
                                    value={item.label || ""}
                                    placeholder="Name"
                                    onChange={(e) =>
                                      updateService(item.id, {
                                        label: e.target.value,
                                      })
                                    }
                                  />
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs text-muted-foreground">
                                      @
                                    </span>
                                    <input
                                      className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-foreground/35"
                                      value={item.serviceHandle || ""}
                                      placeholder="handle"
                                      onChange={(e) =>
                                        updateService(item.id, {
                                          serviceHandle: e.target.value
                                            .replace(/^@/, "")
                                            .trim(),
                                        })
                                      }
                                    />
                                  </div>
                                </>
                              ) : (
                                <>
                                  <p className="truncate text-sm font-medium">
                                    {item.label ||
                                      serviceCategoryLabel(
                                        item.serviceCategory,
                                      )}
                                  </p>
                                  {item.serviceHandle && (
                                    <p className="truncate text-xs text-muted-foreground">
                                      @{item.serviceHandle}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                          {editable ? (
                            <textarea
                              className="min-h-[2.5rem] flex-1 resize-none bg-transparent text-xs leading-snug outline-none placeholder:text-foreground/35"
                              value={item.serviceNotes || ""}
                              placeholder="Notes — quote, date, deposit…"
                              onChange={(e) =>
                                updateService(item.id, {
                                  serviceNotes: e.target.value,
                                })
                              }
                            />
                          ) : (
                            item.serviceNotes && (
                              <p className="text-xs leading-snug text-foreground/80">
                                {item.serviceNotes}
                              </p>
                            )
                          )}
                          {(item.serviceUrl || item.serviceHandle) && (
                            <a
                              href={
                                item.serviceUrl ||
                                `https://www.instagram.com/${item.serviceHandle}/`
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="mt-auto inline-flex items-center gap-1 self-start text-[0.65rem] font-semibold tracking-[0.1em] text-[var(--signal)] uppercase hover:underline"
                              onPointerDown={(ev) => ev.stopPropagation()}
                            >
                              <ExternalLink className="size-3" />
                              Open
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    {(item.type === "line" || item.type === "arrow") && (
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                      >
                        {item.type === "arrow" && (
                          <defs>
                            <marker
                              id={`arrow-${item.id}`}
                              markerWidth="6"
                              markerHeight="6"
                              refX="5"
                              refY="3"
                              orient="auto"
                              markerUnits="strokeWidth"
                            >
                              <path d="M0,0 L6,3 L0,6 Z" fill={stroke} />
                            </marker>
                          </defs>
                        )}
                        <line
                          x1="4"
                          y1="50"
                          x2="96"
                          y2="50"
                          stroke={stroke}
                          strokeWidth={item.strokeWidth ?? 3}
                          vectorEffect="non-scaling-stroke"
                          markerEnd={
                            item.type === "arrow"
                              ? `url(#arrow-${item.id})`
                              : undefined
                          }
                        />
                      </svg>
                    )}
                    {item.type === "icon" && emoji && (
                      <div className="pointer-events-none flex h-full w-full items-center justify-center text-[clamp(1.25rem,5vw,3rem)] leading-none">
                        {emoji}
                      </div>
                    )}
                    {item.type === "icon" && iconSrc && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaDisplayUrl(iconSrc)}
                        alt={item.label || "icon"}
                        className="pointer-events-none h-full w-full object-contain p-[8%]"
                        style={{
                          transform: item.flipX ? "scaleX(-1)" : undefined,
                        }}
                        draggable={false}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        </div>
      </div>

      {cropTarget && (
        <CropImageDialog
          open={cropOpen}
          imageUrl={mediaDisplayUrl(cropTarget.imageUrl!)}
          applying={cropping}
          onOpenChange={(open) => {
            if (!cropping) setCropOpen(open);
          }}
          onApply={applyCrop}
        />
      )}

      {(board.shopMatches?.length ?? 0) > 0 && (
        <div className="border-t border-foreground/10 pt-8">
          <h3 className="font-display text-2xl font-semibold tracking-tight">
            Shop matches
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Pieces in your catalog — open the product or add them to the board.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {board.shopMatches.map((m) => (
              <div
                key={m.id}
                className="group overflow-hidden border border-foreground/10 transition hover:border-foreground/30"
                draggable={editable && !!m.imageUrl}
                onDragStart={(e) => {
                  if (!m.imageUrl) return;
                  e.dataTransfer.setData("text/uri-list", m.imageUrl);
                  e.dataTransfer.setData("text/plain", m.imageUrl);
                  e.dataTransfer.effectAllowed = "copy";
                }}
              >
                <Link href={`/products/${m.id}`} className="block">
                  <div className="aspect-[3/4] bg-muted">
                    {m.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.imageUrl}
                        alt={m.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-1 p-3">
                    <p className="text-sm font-medium leading-snug">{m.title}</p>
                    <p className="text-xs tracking-wide text-muted-foreground uppercase">
                      {m.productType}
                    </p>
                    <p className="text-sm tabular-nums">
                      {formatPrice(m.priceCents, m.currency)}
                    </p>
                  </div>
                </Link>
                {editable && m.imageUrl && (
                  <div className="border-t border-foreground/10 px-3 py-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 w-full rounded-sm"
                      onClick={() => pinShopMatch(m)}
                    >
                      <Plus />
                      Add to board
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <PricingModal
        open={pricingOpen}
        onOpenChange={setPricingOpen}
        featureLabel="AI presentations"
      />
    </section>
  );
}
