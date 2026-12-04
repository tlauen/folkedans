import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { activeMelody } from "@/lib/melodies";
import { melodyHeaders, melodyError } from "@/lib/melody-http";
const cached = unstable_cache(activeMelody, ["active-melody-v5"], {
  tags: ["melodies"],
  revalidate: 300,
});
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const track = await cached(id);
    return NextResponse.json(
      {
        id,
        revision: track.revision,
        content_hash: track.content_hash,
        tempo: track.tempo,
        instrument: "instrument" in track ? track.instrument : "piano",
        beat_unit: track.beat_unit,
        score_update: track.score_update,
        xml_url: `/api/melodies/${id}/versions/${track.revision}`,
      },
      { headers: melodyHeaders },
    );
  } catch (error) {
    return melodyError(error);
  }
}
