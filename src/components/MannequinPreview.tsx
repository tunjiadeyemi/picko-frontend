"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Center,
  ContactShadows,
  Environment,
  OrbitControls,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import * as THREE from "three";
import { Box, Loader2, Sparkles, X } from "lucide-react";
import { api, ApiError, mediaDisplayUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export type MannequinSlot = "dress" | "top" | "bottom";

export type MannequinOutfit = Partial<Record<MannequinSlot, string>>;

type Props = {
  open: boolean;
  outfit: MannequinOutfit;
  garmentCategory?: string;
  onClose: () => void;
  onClearSlot: (slot: MannequinSlot) => void;
  onClearAll: () => void;
};

const SKIN = "#e0c4ae";

const SLOT_LABEL: Record<MannequinSlot, string> = {
  dress: "Dress",
  top: "Top",
  bottom: "Bottom",
};

function primarySlot(outfit: MannequinOutfit): MannequinSlot | null {
  if (outfit.dress) return "dress";
  if (outfit.top) return "top";
  if (outfit.bottom) return "bottom";
  return null;
}

function GhostMannequin() {
  return (
    <group position={[-0.85, -1.05, 0]} scale={0.85}>
      <mesh position={[0, 2.55, 0]}>
        <sphereGeometry args={[0.18, 24, 24]} />
        <meshStandardMaterial color={SKIN} roughness={0.8} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <capsuleGeometry args={[0.26, 0.5, 6, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.8} transparent opacity={0.28} />
      </mesh>
      <mesh position={[-0.14, 0.55, 0]}>
        <capsuleGeometry args={[0.1, 0.55, 4, 10]} />
        <meshStandardMaterial color={SKIN} roughness={0.8} transparent opacity={0.25} />
      </mesh>
      <mesh position={[0.14, 0.55, 0]}>
        <capsuleGeometry args={[0.1, 0.55, 4, 10]} />
        <meshStandardMaterial color={SKIN} roughness={0.8} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

/** Cutout PNG as a soft “sculpture” card — what you get without Meshy. */
function CutoutSculpture({ url }: { url: string }) {
  const texture = useTexture(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const aspect = useMemo(() => {
    const img = texture.image as { width?: number; height?: number } | undefined;
    if (img?.width && img?.height) return img.width / img.height;
    return 0.75;
  }, [texture]);

  const h = 1.7;
  const w = h * aspect;

  return (
    <group position={[0.35, 0.05, 0]}>
      {/* Slight depth: back plate + front cutout */}
      <mesh position={[0, 0, -0.04]} castShadow>
        <planeGeometry args={[w * 0.98, h * 0.98]} />
        <meshStandardMaterial color="#c4a48c" roughness={0.9} />
      </mesh>
      <mesh castShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.2}
          roughness={0.55}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function GlbAsset({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  return (
    <Center position={[0.2, 0, 0]} disableY>
      <primitive object={cloned} scale={1.4} />
    </Center>
  );
}

function Scene({
  cutoutUrl,
  glbUrl,
}: {
  cutoutUrl: string | null;
  glbUrl: string | null;
}) {
  return (
    <>
      <color attach="background" args={["#eceef2"]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 5, 4]} intensity={1.15} castShadow />
      <directionalLight position={[-2, 2, -2]} intensity={0.35} />
      <GhostMannequin />
      {glbUrl ? (
        <Suspense fallback={null}>
          <GlbAsset url={glbUrl} />
        </Suspense>
      ) : cutoutUrl ? (
        <Suspense fallback={null}>
          <CutoutSculpture url={cutoutUrl} />
        </Suspense>
      ) : null}
      <ContactShadows
        position={[0, -1.05, 0]}
        opacity={0.4}
        scale={6}
        blur={2.2}
        far={4}
      />
      <Environment preset="city" />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={2}
        maxDistance={6}
        target={[0.1, 0.2, 0]}
      />
    </>
  );
}

async function cutoutGarment(src: string): Promise<string> {
  const { removeBackground } = await import("@imgly/background-removal");
  const blob = await removeBackground(src, {
    proxyToWorker: true,
    device: "gpu",
    model: "isnet_fp16",
  });
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read cutout"));
    reader.readAsDataURL(blob);
  });
}

export function MannequinPreview({
  open,
  outfit,
  onClose,
  onClearSlot,
  onClearAll,
}: Props) {
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [glbUrl, setGlbUrl] = useState<string | null>(null);
  const [cutting, setCutting] = useState(false);
  const [meshing, setMeshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const focus = primarySlot(outfit);
  const garmentUrl = focus ? outfit[focus] : undefined;
  const displaySrc = garmentUrl ? mediaDisplayUrl(garmentUrl) : "";

  useEffect(() => {
    setCutoutUrl(null);
    setGlbUrl(null);
    setError(null);
    setStatus(null);
  }, [garmentUrl]);

  async function buildCutoutPreview() {
    if (!displaySrc) return;
    setCutting(true);
    setError(null);
    setGlbUrl(null);
    setStatus("Removing background…");
    try {
      const dataUrl = await cutoutGarment(displaySrc);
      setCutoutUrl(dataUrl);
      setStatus(
        "Cutout ready — orbit it. Optional: AI mesh (free HF Space, can be slow/busy).",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Background removal failed");
      setStatus(null);
    } finally {
      setCutting(false);
    }
  }

  async function buildAiMesh() {
    if (!garmentUrl) return;
    setMeshing(true);
    setError(null);
    setStatus("Free HF image→3D (Stable Fast 3D) — often 1–3 min…");
    try {
      // Prefer cutout if we have it — cleaner mesh input
      const imageUrl = cutoutUrl || garmentUrl;
      const data = await api<{
        glbUrl: string;
        provider?: string;
      }>("/inspo/image-to-3d", {
        method: "POST",
        auth: false,
        body: { imageUrl },
      });
      setGlbUrl(data.glbUrl);
      setStatus("AI mesh ready — drag to orbit.");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "3D generation failed";
      setError(msg);
      setStatus(null);
    } finally {
      setMeshing(false);
    }
  }

  if (!open) return null;

  const busy = cutting || meshing;
  const hasPreview = !!(cutoutUrl || glbUrl);

  return (
    <div className="pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-full max-w-md flex-col border-l border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_96%,transparent)] shadow-[-8px_0_24px_rgba(12,14,18,0.06)] backdrop-blur-sm">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-foreground/10 px-4 py-3">
        <div>
          <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Style preview
          </p>
          <h3 className="font-display text-lg font-semibold tracking-tight">
            3D garment
          </h3>
          <p className="mt-1 text-[0.75rem] leading-snug text-muted-foreground">
            Free cutout sculpture anytime. Optional AI mesh uses Hugging Face
            (your existing token) — no paid Meshy key.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-sm"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="relative min-h-0 flex-1 bg-[#eceef2]">
        {hasPreview ? (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            }
          >
            <Canvas
              shadows
              dpr={[1, 1.75]}
              camera={{ position: [1.8, 0.9, 3.2], fov: 35 }}
            >
              <Scene cutoutUrl={cutoutUrl} glbUrl={glbUrl} />
            </Canvas>
          </Suspense>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            {garmentUrl ? (
              <>
                <div className="size-32 overflow-hidden border border-foreground/15 bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={displaySrc}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="max-w-[16rem] text-[0.8rem] text-muted-foreground">
                  Build a 3D cutout of this{" "}
                  {focus ? SLOT_LABEL[focus].toLowerCase() : "piece"} next to a
                  ghost mannequin for scale.
                </p>
              </>
            ) : (
              <p className="text-[0.8rem] text-muted-foreground">
                Select a board image → Top / Bottom / Dress, then preview.
              </p>
            )}
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[color-mix(in_srgb,#eceef2_70%,transparent)] backdrop-blur-[2px]">
            <Loader2 className="size-7 animate-spin text-foreground/60" />
            <p className="px-4 text-center text-[0.8rem] text-muted-foreground">
              {status || "Working…"}
            </p>
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-3 border-t border-foreground/10 px-4 py-3">
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Couldn’t build 3D</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {status && !busy && (
          <p className="text-[0.7rem] text-muted-foreground">{status}</p>
        )}
        <div className="flex flex-wrap gap-2">
          {(["top", "bottom", "dress"] as MannequinSlot[]).map((slot) => {
            const url = outfit[slot];
            return (
              <div
                key={slot}
                className={`flex min-w-[4.5rem] flex-1 items-center gap-1.5 border p-1 ${
                  focus === slot
                    ? "border-[var(--signal)]"
                    : "border-foreground/15"
                }`}
              >
                <div className="size-8 shrink-0 overflow-hidden bg-muted">
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mediaDisplayUrl(url)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="text-[0.6rem] font-semibold tracking-wide uppercase">
                    {SLOT_LABEL[slot]}
                  </p>
                  {url && (
                    <button
                      type="button"
                      className="text-[0.6rem] text-muted-foreground underline"
                      onClick={() => onClearSlot(slot)}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-9 flex-1 rounded-sm bg-foreground text-background hover:bg-foreground/90"
            disabled={!garmentUrl || busy}
            onClick={buildCutoutPreview}
          >
            <Box className="size-3.5" />
            {cutoutUrl ? "Refresh cutout" : "Show 3D cutout"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9 flex-1 rounded-sm"
            disabled={!garmentUrl || busy}
            title="Free Stable Fast 3D on Hugging Face — may queue or hit GPU quota"
            onClick={buildAiMesh}
          >
            <Sparkles className="size-3.5" />
            AI mesh (free)
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            disabled={!Object.keys(outfit).length}
            onClick={() => {
              onClearAll();
              setCutoutUrl(null);
              setGlbUrl(null);
            }}
          >
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}
