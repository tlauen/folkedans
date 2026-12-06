import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { publishedContent } from "@/lib/site-content";
const read = unstable_cache(publishedContent, ["site-content"], {
  tags: ["site-content"],
  revalidate: 300,
});
export async function GET(req: Request) {
  try {
    return NextResponse.json(
      await read(new URL(req.url).searchParams.get("side") || ""),
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=60",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Innhaldstenesta er ikkje tilgjengeleg." },
      {
        status: 503,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
