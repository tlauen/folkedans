import { NextResponse } from "next/server";
import { connection } from "next/server";
import { unstable_cache } from "next/cache";
import { publicAudio } from "@/lib/audio";
const cached = unstable_cache(publicAudio, ["public-audio-v2"], {
  tags: ["public-audio"],
  revalidate: 86400,
});
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};
export async function GET() {
  await connection();
  try {
    return NextResponse.json(await cached(), { headers });
  } catch {
    return NextResponse.json(
      { enabled: false, recordings: [], ballads: [] },
      { status: 503, headers },
    );
  }
}
