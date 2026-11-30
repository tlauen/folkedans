import { NextRequest, NextResponse } from "next/server";
import { listEntities } from "@/lib/store";
import { catalog } from "@/lib/catalog";
import { configured } from "@/lib/db";
import { kindNames, type Kind } from "@/lib/domain";
export async function GET(req: NextRequest) {
  const search = (req.nextUrl.searchParams.get("q") || "").slice(0, 100),
    raw = req.nextUrl.searchParams.get("kind"),
    kind = raw && raw in kindNames ? (raw as Kind) : undefined;
  const result = configured()
    ? await listEntities(search, kind)
    : catalog(search, kind).slice(0, 40);
  return NextResponse.json(
    result.map(
      ({
        id,
        kind,
        label,
        aliases,
        details,
        version,
        public_path,
        active,
        merged_into,
        count,
      }) => ({
        id,
        kind,
        label,
        aliases,
        details,
        version,
        public_path,
        active,
        merged_into,
        count,
      }),
    ),
  );
}
