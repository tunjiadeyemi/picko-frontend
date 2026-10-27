const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export const TOKEN_KEY = "picko_access_token";

/**
 * Browser-displayable URL for remote CDN images (Instagram hotlink blocks).
 * Data URLs and same-origin API URLs are returned as-is.
 */
export function mediaDisplayUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;
  if (url.startsWith(API_URL)) return url;
  // Already a relative proxy path
  if (url.startsWith("/inspo/media")) return `${API_URL}${url}`;
  try {
    const host = new URL(url).hostname;
    const needsProxy =
      /instagram\.com|cdninstagram\.com|fbcdn\.net|twimg\.com|pinimg\.com|pinterest\./i.test(
        host,
      );
    if (needsProxy) {
      return `${API_URL}/inspo/media?url=${encodeURIComponent(url)}`;
    }
  } catch {
    /* ignore */
  }
  return url;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type RequestOpts = {
  method?: string;
  body?: unknown;
  token?: string | null;
  auth?: boolean;
};

export async function api<T>(path: string, opts: RequestOpts = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = opts.token ?? (opts.auth === false ? null : getToken());
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });

  if (res.status === 204) return undefined as T;

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const nested =
      data.message &&
      typeof data.message === "object" &&
      !Array.isArray(data.message)
        ? (data.message as Record<string, unknown>)
        : null;
    const message =
      (typeof data.message === "string" && data.message) ||
      (Array.isArray(data.message) && data.message.join(", ")) ||
      (typeof nested?.message === "string" && nested.message) ||
      (typeof data.error === "string" && data.error) ||
      `Request failed (${res.status})`;
    const code =
      (typeof data.code === "string" && data.code) ||
      (typeof nested?.code === "string" && nested.code) ||
      undefined;
    throw new ApiError(message, res.status, code);
  }
  return data as T;
}

export async function apiServer<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API ${path} failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function uploadToPresignedUrl(uploadUrl: string, file: File) {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!res.ok) {
    throw new Error(`Upload failed (${res.status})`);
  }
}
