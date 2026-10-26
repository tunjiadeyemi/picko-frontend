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
} from "react";
import {
  Check,
  Copy,
  Crop,
  Download,
  ImagePlus,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Share2,
  Square,
  Trash2,
  Type,
  Wand2,
} from "lucide-react";
import { api, mediaDisplayUrl } from "@/lib/api";
import {
  EXTRA_COLORS,
  MOODBOARD_EMOJIS,
  MOODBOARD_FONTS,
} from "@/lib/moodboard-icons";
import { layoutFromTiles } from "@/lib/moodboard-layout";
import type {
  MoodboardLayoutItem,
  MoodboardResult,
  SavedMoodboard,
} from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  CropImageDialog,
  type CropRect,
} from "@/components/CropImageDialog";

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

type DragMode =
  | {
      kind: "move";
      id: string;
      startX: number;
      startY: number;
      orig: MoodboardLayoutItem;
    }
  | {
      kind: "resize";
      id: string;
      edge: Edge;
      startX: number;
      startY: number;
      orig: MoodboardLayoutItem;
    };

const EDGE_PX = 10;
const MIN_W = 4;
const MIN_H = 3;
const NAV_OFFSET = 56; // top-14
const EMOJI_W = 10;
const EMOJI_H = 8;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function hitEdge(
  localX: number,
  localY: number,
  widthPx: number,
  heightPx: number,
): Edge | null {
  const nearL = localX <= EDGE_PX;
  const nearR = localX >= widthPx - EDGE_PX;
  const nearT = localY <= EDGE_PX;
  const nearB = localY >= heightPx - EDGE_PX;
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
    item.type === "line" ||
    item.type === "arrow" ||
    item.type === "icon"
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
};

export function EditableMoodboard({
  board,
  onBoardUpdate,
  editable = true,
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boardScrollRef = useRef<HTMLDivElement>(null);
  const vectorInputRef = useRef<HTMLInputElement>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<MoodboardLayoutItem[]>(() =>
    layoutFromTiles(board),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverEdge, setHoverEdge] = useState<Edge | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const [customColors, setCustomColors] = useState<string[]>([]);
  const [pickerColor, setPickerColor] = useState("#FF3B1F");
  const [emojisOpen, setEmojisOpen] = useState(false);
  const [pendingEmoji, setPendingEmoji] = useState<string | null>(null);
  const [utilsVisible, setUtilsVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(
    board.shareSlug
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/inspo/b/${board.shareSlug}`
      : null,
  );
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setSelectedId(null);
    setPendingEmoji(null);
    setCropOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.imageUrl, board.aesthetic, board.shareSlug]);

  useEffect(() => {
    if (board.shareSlug) {
      setShareUrl(`${window.location.origin}/inspo/b/${board.shareSlug}`);
    }
  }, [board.shareSlug]);

  /** When utils are pinned at the top, wheel scrolls the board first. */
  useEffect(() => {
    const stage = stageRef.current;
    const scroller = boardScrollRef.current;
    if (!stage || !scroller) return;

    const onWheel = (e: WheelEvent) => {
      const top = stage.getBoundingClientRect().top;
      if (top > NAV_OFFSET + 2) return;

      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const maxScroll = scrollHeight - clientHeight;
      if (maxScroll <= 1) return;

      const atTop = scrollTop <= 0;
      const atBottom = scrollTop >= maxScroll - 1;
      const down = e.deltaY > 0;
      const up = e.deltaY < 0;

      if ((down && !atBottom) || (up && !atTop)) {
        e.preventDefault();
        scroller.scrollTop = clamp(scrollTop + e.deltaY, 0, maxScroll);
      }
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [utilsVisible]);

  const persist = useCallback(
    (next: MoodboardLayoutItem[]) => {
      setItems(next);
      onBoardUpdate?.({ ...board, layout: next });
    },
    [board, onBoardUpdate],
  );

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
    setSelectedId(id);
  }

  function onTextTool() {
    setPendingEmoji(null);
    setCropOpen(false);
    setEmojisOpen(false);
    // Second click on Text hides font options
    if (selected?.type === "text") {
      setSelectedId(null);
      return;
    }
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
      },
    ]);
    setSelectedId(id);
  }

  function pickEmoji(emoji: string) {
    setPendingEmoji(emoji);
    setEmojisOpen(false);
    setCropOpen(false);
    setSelectedId(null);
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
    setSelectedId(id);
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

  function applyColor(color: string) {
    const hex = color.toUpperCase();
    if (canRecolor(selected) && selectedId) {
      persist(
        items.map((i) => {
          if (i.id !== selectedId) return i;
          if (i.type === "frame") return { ...i, bg: hex, color: hex };
          if (i.type === "text") return { ...i, color: hex };
          if (i.type === "swatch") return { ...i, color: hex, label: hex };
          if (i.type === "line" || i.type === "arrow" || i.type === "icon") {
            return { ...i, stroke: hex, color: hex };
          }
          return i;
        }),
      );
      return;
    }
    const z = maxZ(items) + 1;
    const id = crypto.randomUUID();
    persist([
      ...items,
      {
        id,
        type: "swatch",
        x: 70,
        y: 20,
        w: 18,
        h: 16,
        z,
        color: hex,
        label: hex,
      },
    ]);
    setSelectedId(id);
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
      setSelectedId(id);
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
      setSelectedId(id);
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
    setRemovingBg(true);
    setError(null);
    setCropOpen(false);
    try {
      const { removeBackground: cutout } = await import(
        "@imgly/background-removal"
      );
      const src = mediaDisplayUrl(selected.imageUrl);
      const blob = await cutout(src);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read cutout"));
        reader.readAsDataURL(blob);
      });
      persist(
        items.map((i) =>
          i.id === selected.id
            ? { ...i, imageUrl: dataUrl, label: i.label || "Cutout" }
            : i,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Background removal failed — try again on a clear subject photo",
      );
    } finally {
      setRemovingBg(false);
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
    if (!selectedId) return;
    persist(items.filter((i) => i.id !== selectedId));
    setSelectedId(null);
    setCropOpen(false);
  }

  function bringForward() {
    if (!selectedId) return;
    const top = maxZ(items) + 1;
    persist(items.map((i) => (i.id === selectedId ? { ...i, z: top } : i)));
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
    setSelectedId(null);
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
    const el = e.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const edge = hitEdge(
      e.clientX - rect.left,
      e.clientY - rect.top,
      rect.width,
      rect.height,
    );
    setSelectedId(item.id);
    setItems((prev) => {
      const top = maxZ(prev) + 1;
      return prev.map((i) => (i.id === item.id ? { ...i, z: top } : i));
    });

    dragRef.current = edge
      ? {
          kind: "resize",
          id: item.id,
          edge,
          startX: e.clientX,
          startY: e.clientY,
          orig: { ...item },
        }
      : {
          kind: "move",
          id: item.id,
          startX: e.clientX,
          startY: e.clientY,
          orig: { ...item },
        };
    el.setPointerCapture(e.pointerId);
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
    const bw = boardEl.clientWidth;
    const bh = boardEl.clientHeight;
    const dx = ((e.clientX - dragRef.current.startX) / bw) * 100;
    const dy = ((e.clientY - dragRef.current.startY) / bh) * 100;
    const orig = dragRef.current.orig;

    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== item.id) return it;
        if (dragRef.current?.kind === "move") {
          return {
            ...it,
            x: clamp(orig.x + dx, 0, 100 - it.w),
            y: clamp(orig.y + dy, 0, 100 - it.h),
          };
        }
        if (dragRef.current?.kind === "resize") {
          const edge = dragRef.current.edge;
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
          return { ...it, x, y, w, h };
        }
        return it;
      }),
    );
  }

  function onItemPointerUp(e: ReactPointerEvent) {
    if (!dragRef.current) return;
    dragRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    setItems((prev) => {
      onBoardUpdate?.({ ...board, layout: prev });
      return prev;
    });
  }

  function updateText(id: string, text: string) {
    persist(items.map((i) => (i.id === id ? { ...i, text } : i)));
  }

  async function saveBoard() {
    setSaving(true);
    setError(null);
    try {
      const payload = { ...board, layout: items };
      const saved = await api<SavedMoodboard>("/inspo/moodboards", {
        method: "POST",
        body: { payload },
        auth: false,
      });
      const url = `${window.location.origin}${saved.sharePath}`;
      setShareUrl(url);
      onBoardUpdate?.({ ...payload, shareSlug: saved.shareSlug });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function copyShare() {
    let url = shareUrl;
    if (!url) {
      setSaving(true);
      try {
        const payload = { ...board, layout: items };
        const saved = await api<SavedMoodboard>("/inspo/moodboards", {
          method: "POST",
          body: { payload },
          auth: false,
        });
        url = `${window.location.origin}${saved.sharePath}`;
        setShareUrl(url);
        onBoardUpdate?.({ ...payload, shareSlug: saved.shareSlug });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Save failed");
        return;
      } finally {
        setSaving(false);
      }
    }
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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

  return (
    <section className="picko-rise space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {board.title}
          </h2>
          <p className="mt-2 text-[0.7rem] tracking-[0.16em] text-muted-foreground uppercase">
            Aesthetic · {board.aesthetic}
          </p>
          {board.description && (
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              {board.description}
            </p>
          )}
        </div>
      </div>

      {!editable && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            onClick={copyShare}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            onClick={exportJson}
          >
            <Download />
            Export
          </Button>
        </div>
      )}

      {shareUrl && (
        <p className="text-sm text-muted-foreground">
          Share:{" "}
          <a
            href={shareUrl}
            className="picko-underline break-all text-foreground"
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
        className="sticky top-14 z-20 -mx-4 flex h-[calc(100dvh-3.5rem)] flex-col border-y border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_96%,transparent)] md:-mx-0 md:border"
      >
        {editable && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-foreground/10 px-3 py-2">
            <p className="text-[0.7rem] tracking-[0.12em] text-muted-foreground uppercase">
              Moodboard tools
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-8 rounded-sm"
              onClick={() => setUtilsVisible((v) => !v)}
            >
              {utilsVisible ? <PanelLeftClose /> : <PanelLeftOpen />}
              {utilsVisible ? "Hide tools" : "Show tools"}
            </Button>
          </div>
        )}

        {editable && utilsVisible && (
          <div className="shrink-0 border-b border-foreground/10 px-3 py-3">
            <div className="flex flex-wrap items-center gap-2">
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
                onClick={onTextTool}
              >
                <Type />
                Text
              </Button>
              <Button
                type="button"
                variant="outline"
                className={`h-9 rounded-sm ${emojisOpen || pendingEmoji ? "border-[var(--signal)]" : ""}`}
                onClick={() => {
                  setEmojisOpen((v) => !v);
                  if (emojisOpen) setPendingEmoji(null);
                }}
              >
                <span className="text-base leading-none">✨</span>
                Emoji
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={() => pictureInputRef.current?.click()}
              >
                <ImagePlus />
                Picture
              </Button>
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
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={bringForward}
                disabled={!selectedId}
              >
                Front
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={removeSelected}
                disabled={!selectedId}
              >
                <Trash2 />
                Delete
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={openCrop}
                disabled={!cropTarget}
                title="Select a picture first"
              >
                <Crop />
                Crop
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={removeBackground}
                disabled={
                  removingBg ||
                  selected?.type !== "image" ||
                  !selected.imageUrl
                }
                title="Select a picture first"
              >
                {removingBg ? <Loader2 className="animate-spin" /> : <Wand2 />}
                {removingBg ? "Cutting…" : "Remove BG"}
              </Button>
              <span className="mx-1 hidden h-5 w-px bg-foreground/15 sm:block" />
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={saveBoard}
                disabled={saving}
              >
                {saving ? <Loader2 className="animate-spin" /> : <Share2 />}
                Save
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={copyShare}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-sm"
                onClick={exportJson}
              >
                <Download />
                Export
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                {canRecolor(selected) ? "Recolor selected" : "Colors"}
              </span>
              {palette.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={
                    canRecolor(selected)
                      ? `Apply ${c} to selected`
                      : `Add swatch ${c}`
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
                title="Pick any color"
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
            </div>

            {emojisOpen && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-foreground/10 pt-3">
                {MOODBOARD_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    title={`Place ${emoji} — then click the board`}
                    onClick={() => pickEmoji(emoji)}
                    className={`flex size-10 items-center justify-center border bg-card/60 text-xl hover:border-foreground/40 ${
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
                  className="flex size-10 items-center justify-center border border-dashed border-foreground/25 bg-card/40 text-lg text-muted-foreground hover:border-foreground/50 hover:text-foreground"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            )}

            {pendingEmoji && (
              <p className="mt-2 text-[0.75rem] text-[var(--signal)]">
                Click anywhere on the board to place {pendingEmoji}
              </p>
            )}

            {selected?.type === "text" && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-3">
                <span className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Font
                </span>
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
                <span className="text-[0.65rem] text-muted-foreground">
                  Click Text again to hide
                </span>
              </div>
            )}

          </div>
        )}

        <div className="relative min-h-0 flex-1">
          {editable && !utilsVisible && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="absolute top-3 right-3 z-40 h-8 rounded-sm bg-[color-mix(in_srgb,var(--mist)_90%,transparent)] backdrop-blur-sm"
              onClick={() => setUtilsVisible(true)}
            >
              <PanelLeftOpen />
              Tools
            </Button>
          )}
          <div
            ref={boardScrollRef}
            className="h-full overflow-auto overscroll-contain"
          >
            <div
              ref={boardRef}
              className={`relative aspect-[4/5] w-full min-h-full select-none bg-[linear-gradient(160deg,#e9ebf0,#dfe3ea_40%,#e6e8ed)] ${
                pendingEmoji ? "cursor-crosshair" : ""
              }`}
              onPointerDown={onBoardPointerDown}
            >
              {sorted.map((item) => {
                const isSelected = selectedId === item.id;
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

                return (
                  <div
                    key={item.id}
                    data-item-id={item.id}
                    className={`absolute ${
                      item.type === "line" || item.type === "arrow"
                        ? "overflow-visible"
                        : "overflow-hidden"
                    } ${
                      isSelected && editable
                        ? "outline outline-1 outline-[var(--signal)] outline-offset-0"
                        : ""
                    } ${item.type === "frame" || item.type === "line" || item.type === "arrow" ? "" : "shadow-[0_1px_0_rgba(12,14,18,0.06)]"}`}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      width: `${item.w}%`,
                      height: `${item.h}%`,
                      zIndex: item.z,
                      cursor: pendingEmoji
                        ? "crosshair"
                        : editable
                          ? cursorForEdge(isSelected ? hoverEdge : null)
                          : "default",
                      background:
                        item.type === "frame"
                          ? item.bg || item.color || "#F3F4F7"
                          : item.type === "swatch"
                            ? item.color
                            : item.type === "text"
                              ? item.bg || "#F3F4F7"
                              : item.type === "line" ||
                                  item.type === "arrow" ||
                                  item.type === "icon"
                                ? "transparent"
                                : undefined,
                    }}
                    onPointerDown={(e) => onItemPointerDown(e, item)}
                    onPointerMove={(e) => onItemPointerMove(e, item)}
                    onPointerUp={onItemPointerUp}
                    onPointerCancel={onItemPointerUp}
                  >
                    {item.type === "image" && item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaDisplayUrl(item.imageUrl)}
                        alt={item.label || ""}
                        className="pointer-events-none h-full w-full object-cover"
                        draggable={false}
                      />
                    )}
                    {item.type === "swatch" && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/45 px-2 py-1 text-[0.65rem] text-white">
                        {item.label || item.color}
                      </div>
                    )}
                    {item.type === "text" && (
                      <div
                        className="flex h-full flex-col p-2 md:p-3"
                        style={{
                          fontFamily:
                            item.fontFamily || MOODBOARD_FONTS[0].family,
                          color: item.color || "#0C0E12",
                        }}
                      >
                        {item.label && (
                          <p className="pointer-events-none text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                            {item.label}
                          </p>
                        )}
                        {editable ? (
                          <textarea
                            className="mt-1 min-h-0 flex-1 resize-none bg-transparent text-sm leading-snug outline-none"
                            value={item.text || ""}
                            onChange={(ev) =>
                              updateText(item.id, ev.target.value)
                            }
                            onPointerDown={(ev) => ev.stopPropagation()}
                            style={{
                              fontFamily:
                                item.fontFamily || MOODBOARD_FONTS[0].family,
                            }}
                          />
                        ) : (
                          <p className="mt-1 text-sm leading-snug">
                            {item.text}
                          </p>
                        )}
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

      {board.shopMatches?.length > 0 && (
        <div className="border-t border-foreground/10 pt-8">
          <h3 className="font-display text-2xl font-semibold tracking-tight">
            Shop matches
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Pieces in your catalog that fit this vibe.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {board.shopMatches.map((m) => (
              <Link
                key={m.id}
                href={`/products/${m.id}`}
                className="group block overflow-hidden border border-foreground/10 transition hover:border-foreground/30"
              >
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
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
