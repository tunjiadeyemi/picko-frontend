"use client";

import Lenis from "lenis";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import type { GalleryItem } from "@/lib/types";

type ParallaxScrollProps = {
  items: GalleryItem[];
  columns?: number;
  minY?: number;
  maxY?: number;
  repeats?: number;
};

type LoopedItem = GalleryItem & { loopKey: string };

function splitColumns<T>(items: T[], cols: number): T[][] {
  const out = Array.from({ length: cols }, () => [] as T[]);
  items.forEach((item, i) => {
    out[i % cols]!.push(item);
  });
  return out;
}

function loopColumn(items: GalleryItem[], repeats: number): LoopedItem[] {
  const out: LoopedItem[] = [];
  for (let r = 0; r < repeats; r++) {
    for (const item of items) {
      out.push({ ...item, loopKey: `${item.id}__${r}` });
    }
  }
  return out;
}

/**
 * Spacery-style sticky stage: clipped window, staggered columns, smooth Lenis,
 * looped stacks so the frame stays full while you scroll the runway.
 */
export function ParallaxScroll({
  items,
  columns = 4,
  minY = 1.1,
  maxY = 2.6,
  repeats = 4,
}: ParallaxScrollProps) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const colCount = width > 0 && width < 768 ? Math.min(2, columns) : columns;

  const { adjustedMinY, adjustedMaxY } = useMemo(() => {
    if (width >= 2560) {
      return { adjustedMinY: minY * 0.7, adjustedMaxY: maxY * 0.7 };
    }
    if (width >= 1920) {
      return { adjustedMinY: minY * 0.85, adjustedMaxY: maxY * 0.85 };
    }
    return { adjustedMinY: minY, adjustedMaxY: maxY };
  }, [width, minY, maxY]);

  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: track,
    offset: ["start start", "end end"],
  });

  const columnsArr = useMemo(() => {
    const base = splitColumns(items, colCount);
    // Ensure each column has enough tiles for the tall stage
    return base.map((col) => {
      const filled =
        col.length >= 3
          ? col
          : [...col, ...items].slice(0, Math.max(3, col.length));
      return loopColumn(filled, repeats);
    });
  }, [items, colCount, repeats]);

  const factors = useMemo(
    () =>
      columnsArr.map((_, i) =>
        columnsArr.length === 1
          ? adjustedMinY
          : adjustedMinY +
            ((adjustedMaxY - adjustedMinY) * i) / (columnsArr.length - 1),
      ),
    [columnsArr, adjustedMinY, adjustedMaxY],
  );

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={track} className="show-gallery-track">
      <div className="show-gallery" aria-label="Spacery gallery">
        {columnsArr.map((colItems, i) => (
          <ParallaxColumn
            key={i}
            items={colItems}
            progress={scrollYProgress}
            speed={factors[i] ?? adjustedMinY}
            repeats={repeats}
          />
        ))}
      </div>
    </div>
  );
}

function ParallaxColumn({
  items,
  progress,
  speed,
  repeats,
}: {
  items: LoopedItem[];
  progress: MotionValue<number>;
  speed: number;
  repeats: number;
}) {
  const router = useRouter();
  const columnRef = useRef<HTMLDivElement>(null);
  const [setHeight, setSetHeight] = useState(0);
  const [vh, setVh] = useState(900);

  useEffect(() => {
    setVh(window.innerHeight);
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const el = columnRef.current;
    if (!el) return;
    const measure = () => {
      const total = el.scrollHeight;
      setSetHeight(repeats > 0 ? total / repeats : total);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items, repeats]);

  // Continuous travel + wrap — Spacery motion without running out of strip
  const y = useTransform(progress, (p) => {
    if (!setHeight) return 0;
    const travel = Math.max(setHeight * speed, vh * speed);
    const raw = p * travel;
    const wrapped = raw % setHeight;
    return -wrapped;
  });

  function pinItem(item: GalleryItem) {
    const href = `/inspo?url=${encodeURIComponent(item.imageUrl)}&title=${encodeURIComponent(item.title)}`;
    router.push(href);
  }

  return (
    <motion.div ref={columnRef} style={{ y }} className="show-gallery-column">
      {items.map((item, index) => (
        <GalleryImage
          key={item.loopKey}
          item={item}
          onClick={() => pinItem(item)}
          loading={index < 6 ? "eager" : "lazy"}
        />
      ))}
    </motion.div>
  );
}

function GalleryImage({
  item,
  onClick,
  loading = "lazy",
}: {
  item: GalleryItem;
  onClick: () => void;
  loading?: "lazy" | "eager";
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      className="show-gallery-image overflow-hidden cursor-pointer relative border-0 p-0 text-left"
      title={`Pin “${item.title}” to a board`}
    >
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 animate-pulse bg-[#0a0a0a]" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.imageUrl}
        alt={item.title}
        loading={loading}
        decoding="async"
        className={`optimized-gallery-image object-cover w-full h-full transition-transform duration-1000 ease-out ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#141414]">
          <span className="text-sm text-neutral-500">Image unavailable</span>
        </div>
      )}
    </button>
  );
}
