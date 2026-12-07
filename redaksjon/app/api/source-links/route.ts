import { NextResponse, connection } from "next/server";
import { unstable_cache } from "next/cache";
import { publicSourceLinks } from "@/lib/source-links";
const cached = unstable_cache(publicSourceLinks, ["public-source-links-v1"], {
  tags: ["public-source-links"],
  revalidate: 86400,
});
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};
export async function GET(request: Request) {
  await connection();
  const bin = new URL(request.url).searchParams.get("bin") || "";
  if (!/^\d{4}$/.test(bin))
    return NextResponse.json(
      { error: "Ugyldig BIN." },
      { status: 400, headers },
    );
  try {
    return NextResponse.json({ bin, links: await cached(bin) }, { headers });
  } catch {
    return NextResponse.json(
      { error: "Kjeldekoplingane er mellombels utilgjengelege." },
      { status: 503, headers },
    );
  }
}
