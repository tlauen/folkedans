import { publicDances } from "@/lib/dances";
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json(await publicDances(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Uttrekket er ikkje tilgjengeleg." },
      { status: 503 },
    );
  }
}
