"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type CropRect = { x: number; y: number; w: number; h: number };

type Edge = "nw" | "ne" | "sw" | "se";

type CropDrag =
  | { kind: "move"; startX: number; startY: number; orig: CropRect }
  | {
      kind: "resize";
      edge: Edge;
      startX: number;
      startY: number;
      orig: CropRect;
    };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function cursorForEdge(edge: Edge) {
  return edge === "nw" || edge === "se" ? "nwse-resize" : "nesw-resize";
}

type Props = {
  open: boolean;
  imageUrl: string;
  applying?: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (crop: CropRect) => void;
};

export function CropImageDialog({
  open,
  imageUrl,
  applying = false,
  onOpenChange,
  onApply,
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<CropDrag | null>(null);
  const [aspect, setAspect] = useState(1);
  const [crop, setCrop] = useState<CropRect>({
    x: 0.1,
    y: 0.1,
    w: 0.8,
    h: 0.8,
  });

  useEffect(() => {
    if (open) {
      setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
      dragRef.current = null;
    }
  }, [open, imageUrl]);

  function onPointerDown(e: ReactPointerEvent, edge: Edge | null) {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = edge
      ? {
          kind: "resize",
          edge,
          startX: e.clientX,
          startY: e.clientY,
          orig: { ...crop },
        }
      : {
          kind: "move",
          startX: e.clientX,
          startY: e.clientY,
          orig: { ...crop },
        };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent) {
    if (!dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / rect.width;
    const dy = (e.clientY - dragRef.current.startY) / rect.height;
    const orig = dragRef.current.orig;
    const min = 0.08;

    if (dragRef.current.kind === "move") {
      setCrop({
        ...orig,
        x: clamp(orig.x + dx, 0, 1 - orig.w),
        y: clamp(orig.y + dy, 0, 1 - orig.h),
      });
      return;
    }

    const edge = dragRef.current.edge;
    let x = orig.x;
    let y = orig.y;
    let w = orig.w;
    let h = orig.h;
    if (edge.includes("e")) w = clamp(orig.w + dx, min, 1 - orig.x);
    if (edge.includes("s")) h = clamp(orig.h + dy, min, 1 - orig.y);
    if (edge.includes("w")) {
      const nextW = clamp(orig.w - dx, min, orig.x + orig.w);
      x = orig.x + orig.w - nextW;
      w = nextW;
    }
    if (edge.includes("n")) {
      const nextH = clamp(orig.h - dy, min, orig.y + orig.h);
      y = orig.y + orig.h - nextH;
      h = nextH;
    }
    setCrop({ x, y, w, h });
  }

  function onPointerUp(e: ReactPointerEvent) {
    if (!dragRef.current) return;
    dragRef.current = null;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90dvh] gap-0 overflow-hidden rounded-sm border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_96%,white)] p-0 sm:max-w-xl"
        showCloseButton={!applying}
      >
        <DialogHeader className="gap-1 border-b border-foreground/10 px-5 py-4 pr-12">
          <DialogTitle className="font-display text-lg font-semibold tracking-tight">
            Crop picture
          </DialogTitle>
          <DialogDescription>
            Drag the frame or corners, then apply. The board tile will shrink to
            match — no zoom-in.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center px-5 py-4">
          {/*
            Size the stage to the image’s real aspect inside the modal.
            w-full + max-height alone makes a “fat” box; object-fill then stretches.
          */}
          <div
            ref={stageRef}
            className="relative max-h-[min(56dvh,28rem)] max-w-full overflow-hidden bg-[#dfe3ea] select-none"
            style={{
              aspectRatio: `${aspect}`,
              width: `min(100%, calc(min(56dvh, 28rem) * ${aspect}))`,
              height: "auto",
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Crop preview"
              className="pointer-events-none h-full w-full object-contain"
              draggable={false}
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (w > 0 && h > 0) setAspect(w / h);
              }}
            />
            <div
              className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(12,14,18,0.4)]"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
                cursor: "move",
              }}
              onPointerDown={(e) => onPointerDown(e, null)}
            >
              {(["nw", "ne", "sw", "se"] as Edge[]).map((edge) => (
                <button
                  key={edge}
                  type="button"
                  aria-label={`Resize ${edge}`}
                  className="absolute size-3.5 rounded-[1px] bg-white shadow-sm"
                  style={{
                    cursor: cursorForEdge(edge),
                    ...(edge.includes("n") ? { top: -7 } : { bottom: -7 }),
                    ...(edge.includes("w") ? { left: -7 } : { right: -7 }),
                  }}
                  onPointerDown={(e) => onPointerDown(e, edge)}
                />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="rounded-none border-foreground/10 bg-transparent">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            disabled={applying}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="h-9 rounded-sm bg-foreground text-background hover:bg-foreground/90"
            disabled={applying}
            onClick={() => onApply(crop)}
          >
            {applying ? <Loader2 className="animate-spin" /> : <Check />}
            Apply crop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
