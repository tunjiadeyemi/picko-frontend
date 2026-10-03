import { NextResponse } from "next/server";

/** Legacy Supabase OAuth callback — unused with Nest JWT auth. */
export async function GET() {
  return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"));
}
