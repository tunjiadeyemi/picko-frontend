import { Client, handle_file } from "@gradio/client";
import { toCatVtonClothType, type TryOnCategory } from "@/lib/product-types";

function spaceId() {
  const raw =
    process.env.TRYON_HF_SPACE ||
    process.env.TRYON_API_URL ||
    "multimodalart/CatVTON-zerogpu";
  // Accept full URLs or owner/name
  if (raw.includes("huggingface.co/spaces/")) {
    const parts = raw.replace(/\/$/, "").split("/");
    const owner = parts[parts.length - 2];
    const name = parts[parts.length - 1];
    return `${owner}/${name}`;
  }
  if (raw.includes(".hf.space")) {
    return raw;
  }
  return raw;
}

async function fetchAsFile(url: string, filename: string): Promise<File> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch image: ${url} (${res.status})`);
  }
  const buf = await res.arrayBuffer();
  const type = res.headers.get("content-type") || "image/jpeg";
  return new File([buf], filename, { type });
}

function extractImageUrl(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === "string") {
    if (data.startsWith("http") || data.startsWith("data:")) return data;
    return null;
  }
  if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.url === "string") return obj.url;
    if (typeof obj.path === "string") {
      if (obj.path.startsWith("http")) return obj.path;
    }
    if (Array.isArray(data)) {
      for (const item of data) {
        const found = extractImageUrl(item);
        if (found) return found;
      }
    }
  }
  return null;
}

/**
 * Calls multimodalart/CatVTON-zerogpu (and compatible forks).
 * API: /submit_function
 * Inputs: person (ImageEditor), garment, cloth type, steps, cfg, seed, show type
 */
export async function runVirtualTryOn(input: {
  personImageUrl: string;
  productImageUrl: string;
  category: TryOnCategory;
}): Promise<string> {
  const person = await fetchAsFile(input.personImageUrl, "person.jpg");
  const garment = await fetchAsFile(input.productImageUrl, "garment.jpg");
  const clothType = toCatVtonClothType(input.category);

  const client = await Client.connect(spaceId(), {
    hf_token: process.env.HF_TOKEN as `hf_${string}` | undefined,
  });

  const personHandle = handle_file(person);
  const garmentHandle = handle_file(garment);

  // ImageEditor expects a structured value on many Gradio 4/5 Spaces
  const personEditor = {
    background: personHandle,
    layers: [],
    composite: personHandle,
  };

  const result = await client.predict("/submit_function", [
    personEditor,
    garmentHandle,
    clothType, // upper | lower | overall
    30, // inference steps (lower = faster on free GPU)
    2.5, // CFG
    42, // seed
    "result only",
  ]);

  const url = extractImageUrl(result.data);
  if (url) return url;

  throw new Error(
    `Try-on returned no image: ${JSON.stringify(result.data)?.slice(0, 300)}`,
  );
}
