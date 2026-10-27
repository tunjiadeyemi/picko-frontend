import { toPng } from "html-to-image";

export type MotionKind = "feed" | "story";

export type MotionExportOptions = {
  boardEl: HTMLElement;
  title?: string;
  aesthetic?: string;
  kind?: MotionKind;
  /** Total length in ms (default 7500) */
  durationMs?: number;
  fps?: number;
};

function pickMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const t of candidates) {
    if (
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported(t)
    ) {
      return t;
    }
  }
  return "video/webm";
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * Level-A board motion: snapshot the collage, then Ken Burns + fade + title
 * burn-in, recorded to WebM via MediaRecorder.
 */
export async function exportMoodboardMotion(
  opts: MotionExportOptions,
): Promise<Blob> {
  if (typeof window === "undefined") {
    throw new Error("Motion export only runs in the browser");
  }
  if (typeof MediaRecorder === "undefined") {
    throw new Error("This browser can’t record video (MediaRecorder missing)");
  }

  const kind = opts.kind ?? "story";
  const durationMs = opts.durationMs ?? 7500;
  const fps = opts.fps ?? 30;
  const targetW = 1080;
  const targetH = kind === "story" ? 1920 : 1350;

  const dataUrl = await toPng(opts.boardEl, {
    cacheBust: true,
    pixelRatio: Math.max(2, targetW / Math.max(opts.boardEl.clientWidth, 1)),
    backgroundColor: "#e6e8ed",
  });

  const boardImg = new Image();
  boardImg.src = dataUrl;
  await boardImg.decode();

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create canvas");

  const mimeType = pickMimeType();
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error("Motion recording failed"));
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType.split(";")[0] || "video/webm" }));
    };
  });

  recorder.start(100);

  const fitScale = Math.min(
    targetW / boardImg.width,
    targetH / boardImg.height,
  );
  const baseW = boardImg.width * fitScale;
  const baseH = boardImg.height * fitScale;

  const start = performance.now();
  const frameInterval = 1000 / fps;

  await new Promise<void>((resolve) => {
    let lastDrawn = -1;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const frame = Math.floor(elapsed / frameInterval);
      if (frame !== lastDrawn) {
        lastDrawn = frame;
        drawFrame(ctx, {
          boardImg,
          targetW,
          targetH,
          baseW,
          baseH,
          t,
          title: opts.title,
        });
      }

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        // Hold last frame briefly so encoder flushes
        drawFrame(ctx, {
          boardImg,
          targetW,
          targetH,
          baseW,
          baseH,
          t: 1,
          title: opts.title,
        });
        setTimeout(() => {
          recorder.stop();
          stream.getTracks().forEach((tr) => tr.stop());
          resolve();
        }, 120);
      }
    };

    requestAnimationFrame(tick);
  });

  return done;
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  input: {
    boardImg: HTMLImageElement;
    targetW: number;
    targetH: number;
    baseW: number;
    baseH: number;
    t: number;
    title?: string;
  },
) {
  const { targetW, targetH, boardImg, baseW, baseH, t, title } = input;

  ctx.fillStyle = "#0c0e12";
  ctx.fillRect(0, 0, targetW, targetH);

  // Intro fade 0–12%, outro soft hold after 88%
  const fadeIn = easeInOutCubic(Math.min(1, t / 0.12));
  const fadeOut = t > 0.92 ? 1 - easeInOutCubic((t - 0.92) / 0.08) * 0.15 : 1;
  const opacity = fadeIn * fadeOut;

  // Ken Burns: start slightly zoomed + offset, drift to centered 1.0→1.06
  const zoom = lerp(1.1, 1.04, easeInOutCubic(t));
  const panX = lerp(-0.03, 0.02, easeInOutCubic(t));
  const panY = lerp(0.02, -0.025, easeInOutCubic(t));

  const drawW = baseW * zoom;
  const drawH = baseH * zoom;
  const dx = (targetW - drawW) / 2 + panX * targetW;
  const dy = (targetH - drawH) / 2 + panY * targetH;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(boardImg, dx, dy, drawW, drawH);
  ctx.restore();

  // Soft vignette
  const vig = ctx.createRadialGradient(
    targetW / 2,
    targetH / 2,
    targetH * 0.25,
    targetW / 2,
    targetH / 2,
    targetH * 0.75,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, targetW, targetH);

  // Title burn-in after 55%
  if (title?.trim()) {
    const titleT = easeInOutCubic(Math.max(0, Math.min(1, (t - 0.55) / 0.2)));
    if (titleT > 0) {
      const barH = Math.round(targetH * 0.14);
      ctx.globalAlpha = titleT * 0.9;
      ctx.fillStyle = "rgba(12,14,18,0.72)";
      ctx.fillRect(0, targetH - barH, targetW, barH);
      ctx.globalAlpha = titleT;
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 ${Math.round(targetW * 0.042)}px system-ui, sans-serif`;
      ctx.fillText(
        title.trim().slice(0, 42),
        Math.round(targetW * 0.06),
        targetH - Math.round(barH * 0.42),
      );
      ctx.globalAlpha = 1;
    }
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
