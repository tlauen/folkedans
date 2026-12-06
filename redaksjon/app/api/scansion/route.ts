import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { contentPage, pageEdits } from "@/lib/site-content";
const read = unstable_cache(
  async (path: string) => {
    const page = contentPage(path),
      block = page?.blocks.find((b) => b.format === "scansion");
    if (!block) return null;
    const edit = (await pageEdits(path)).find(
      (e) => e.id === block.id && e.source_hash === block.source_hash,
    );
    return edit?.published_html ? {...JSON.parse(edit.published_html),editorial:true} : null;
  },
  ["scansion-content"],
  { tags: ["site-content"], revalidate: 300 },
);
export async function GET(req: Request) {
  try {
    return NextResponse.json(
      await read(new URL(req.url).searchParams.get("side") || ""),
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public,max-age=60",
        },
      },
    );
  } catch {
    return NextResponse.json(null, {
      status: 503,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }
}
