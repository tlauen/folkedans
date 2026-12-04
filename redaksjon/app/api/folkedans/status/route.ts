import { dancePublicationStatus } from "@/lib/dances";
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const s = await dancePublicationStatus();
    return NextResponse.json(
      { pending: s.pending, live_at: s.live_at },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ pending: true }, { status: 503 });
  }
}
