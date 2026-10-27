"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { GalleryItem } from "@/lib/types";

type MobileShowRailsProps = {
  items: GalleryItem[];
  /** Optional row titles — defaults to editorial labels */
  labels?: [string, string, string];
};

function chunkIntoRails(items: GalleryItem[], rails = 3): GalleryItem[][] {
  if (items.length === 0) return Array.from({ length: rails }, () => []);
  const size = Math.ceil(items.length / rails);
  return Array.from({ length: rails }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );
}

export function MobileShowRails({
  items,
  labels = ["Now showing", "More looks", "Keep going"],
}: MobileShowRailsProps) {
  const router = useRouter();
  const rails = useMemo(() => chunkIntoRails(items, 3), [items]);

  function pinItem(item: GalleryItem) {
    const href = `/inspo?url=${encodeURIComponent(item.imageUrl)}&title=${encodeURIComponent(item.title)}`;
    router.push(href);
  }

  return (
    <div className="show-mobile-rails bg-black pb-10 pt-4 text-white">
      {rails.map((row, i) => {
        if (row.length === 0) return null;
        return (
          <section key={labels[i] ?? i} className="show-mobile-rail">
            <header className="flex items-baseline justify-between gap-3 px-4 pb-2">
              <h2 className="text-[0.7rem] font-semibold tracking-[0.16em] text-white/55 uppercase">
                {labels[i] ?? `Row ${i + 1}`}
              </h2>
              <p className="text-[0.65rem] tracking-[0.08em] text-white/35 uppercase">
                Swipe
              </p>
            </header>
            <ul
              className="show-mobile-rail-track"
              aria-label={labels[i] ?? `Gallery row ${i + 1}`}
            >
              {row.map((item, index) => (
                <li key={item.id} className="show-mobile-rail-item">
                  <RailTile
                    item={item}
                    onPin={() => pinItem(item)}
                    loading={i === 0 && index < 3 ? "eager" : "lazy"}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function RailTile({
  item,
  onPin,
  loading,
}: {
  item: GalleryItem;
  onPin: () => void;
  loading: "lazy" | "eager";
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <button
      type="button"
      onClick={onPin}
      className="show-mobile-tile relative block h-full w-full overflow-hidden border-0 p-0 text-left"
      title={`Pin “${item.title}” to a board`}
    >
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 animate-pulse bg-[#141414]" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.imageUrl}
        alt={item.title}
        loading={loading}
        decoding="async"
        className={`h-full w-full object-cover transition-opacity duration-500 ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 pt-8 pb-2.5">
        <span className="line-clamp-2 text-left text-[0.7rem] leading-snug text-white/90">
          {item.title}
        </span>
      </span>
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1a1a1a] text-xs text-neutral-500">
          Unavailable
        </div>
      )}
    </button>
  );
}
