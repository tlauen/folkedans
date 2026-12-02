import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { publicMelodyFeedback } from "@/lib/melodies";
import { AppError } from "@/lib/store";
import { melodyHeaders, melodyError } from "@/lib/melody-http";

const cached = unstable_cache(
  publicMelodyFeedback,
  ["melody-feedback-summary-v1"],
  {
    tags: ["melody-feedback"],
    revalidate: 60,
  },
);

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!process.env.DATABASE_URL)
      throw new AppError("Røystetala er ikkje tilgjengelege akkurat no.", 503);
    const { id } = await context.params;
    const revision = new URL(req.url).searchParams.get("revision") || "";
    if (!/^[a-z0-9-]{1,100}$/.test(revision))
      throw new AppError("Vel ein kjend melodiversjon.");
    return NextResponse.json(await cached(id, revision), {
      headers: melodyHeaders,
    });
  } catch (error) {
    return melodyError(error);
  }
}
