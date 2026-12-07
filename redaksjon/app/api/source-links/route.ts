import { NextResponse, connection } from "next/server";
import { unstable_cache } from "next/cache";
import { publicSourceLinks } from "@/lib/source-links";
const cached = (bin: string) =>
  unstable_cache(
    () => publicSourceLinks(bin),
    ["public-source-links-v2", bin],
    {
      tags: ["public-source-links", "source-votes:" + bin],
      revalidate: 3600,
    },
  )();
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
    const links = await cached(bin);
    // Gamle nettlesarar manglar merking for ukontrollerte lenkjer.
    const visible =
      new URL(request.url).searchParams.get("v") === "2"
        ? links
        : links.filter((link) => link.reviewed);
    return NextResponse.json({ bin, links: visible }, { headers });
  } catch {
    return NextResponse.json(
      { error: "Kjeldekoplingane er mellombels utilgjengelege." },
      { status: 503, headers },
    );
  }
}
