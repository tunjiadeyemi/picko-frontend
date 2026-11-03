/** Sample dominant colors from an image URL (canvas). CORS-friendly when proxied. */

const FALLBACK = ["#2F4F4F", "#C4A574", "#F5F0E8", "#FF3B1F"];

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function extractPaletteFromImageUrl(
  url: string,
  count = 5,
): Promise<string[]> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(FALLBACK.slice(0, count));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map<string, number>();
        for (let i = 0; i < data.length; i += 16) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a < 200) continue;
          const lum = (r + g + b) / 3;
          if (lum < 28 || lum > 230) continue;
          const key = `${Math.round(r / 32) * 32},${Math.round(g / 32) * 32},${Math.round(b / 32) * 32}`;
          buckets.set(key, (buckets.get(key) ?? 0) + 1);
        }
        const top = [...buckets.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, count)
          .map(([k]) => {
            const [r, g, b] = k.split(",").map(Number);
            return toHex(r ?? 0, g ?? 0, b ?? 0);
          });
        resolve(top.length ? top : FALLBACK.slice(0, count));
      } catch {
        resolve(FALLBACK.slice(0, count));
      }
    };
    img.onerror = () => resolve(FALLBACK.slice(0, count));
    img.src = url;
  });
}
