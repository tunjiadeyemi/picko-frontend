import { NextResponse } from "next/server";

/** Kept for compatibility; client clears JWT from localStorage. */
export async function POST() {
  return NextResponse.redirect(new URL("/products", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"));
}
