import { NextResponse } from "next/server";

/** Try-on moved to Nest: POST {API}/tryons */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Try-on is served by the Nest API. Use NEXT_PUBLIC_API_URL /tryons from the client.",
    },
    { status: 410 },
  );
}
