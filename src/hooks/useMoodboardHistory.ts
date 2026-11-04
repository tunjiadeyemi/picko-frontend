"use client";

import { useCallback, useRef, useState } from "react";
import type { MoodboardLayoutItem } from "@/lib/types";

const MAX_DEPTH = 60;
const COALESCE_MS = 700;

export type HistoryMode = boolean | "coalesce";

function cloneLayout(items: MoodboardLayoutItem[]): MoodboardLayoutItem[] {
  return structuredClone(items);
}

/** Undo / redo stack for moodboard layout commits. */
export function useMoodboardHistory() {
  const pastRef = useRef<MoodboardLayoutItem[][]>([]);
  const futureRef = useRef<MoodboardLayoutItem[][]>([]);
  const coalesceArmedRef = useRef(false);
  const coalesceTimerRef = useRef<number | null>(null);
  const [version, setVersion] = useState(0);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const clearCoalesce = useCallback(() => {
    coalesceArmedRef.current = false;
    if (coalesceTimerRef.current != null) {
      window.clearTimeout(coalesceTimerRef.current);
      coalesceTimerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    pastRef.current = [];
    futureRef.current = [];
    clearCoalesce();
    bump();
  }, [bump, clearCoalesce]);

  const pushPast = useCallback(
    (current: MoodboardLayoutItem[]) => {
      pastRef.current.push(cloneLayout(current));
      if (pastRef.current.length > MAX_DEPTH) {
        pastRef.current.splice(0, pastRef.current.length - MAX_DEPTH);
      }
      futureRef.current = [];
      bump();
    },
    [bump],
  );

  /** Record current layout before applying a new commit. */
  const recordBefore = useCallback(
    (current: MoodboardLayoutItem[], mode: HistoryMode = true) => {
      if (mode === false) return;
      if (mode === "coalesce") {
        if (!coalesceArmedRef.current) {
          pushPast(current);
          coalesceArmedRef.current = true;
        }
        if (coalesceTimerRef.current != null) {
          window.clearTimeout(coalesceTimerRef.current);
        }
        coalesceTimerRef.current = window.setTimeout(() => {
          coalesceArmedRef.current = false;
          coalesceTimerRef.current = null;
        }, COALESCE_MS);
        return;
      }
      clearCoalesce();
      pushPast(current);
    },
    [clearCoalesce, pushPast],
  );

  const undo = useCallback(
    (current: MoodboardLayoutItem[]): MoodboardLayoutItem[] | null => {
      const prev = pastRef.current.pop();
      if (!prev) return null;
      futureRef.current.push(cloneLayout(current));
      clearCoalesce();
      bump();
      return prev;
    },
    [bump, clearCoalesce],
  );

  const redo = useCallback(
    (current: MoodboardLayoutItem[]): MoodboardLayoutItem[] | null => {
      const next = futureRef.current.pop();
      if (!next) return null;
      pastRef.current.push(cloneLayout(current));
      clearCoalesce();
      bump();
      return next;
    },
    [bump, clearCoalesce],
  );

  return {
    version,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    recordBefore,
    pushPast,
    undo,
    redo,
    reset,
    cloneLayout,
  };
}
