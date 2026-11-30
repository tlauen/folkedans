import { currentEditor } from "@/lib/auth";
import { exportPublic } from "@/lib/store";
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const u = await currentEditor();
  if (!u || (u.role !== "admin" && (!u.can_publish || u.domains.length !== 3)))
    return new NextResponse("Ingen tilgang", { status: 403 });
  return new NextResponse(
    JSON.stringify(await exportPublic(), null, 2) + "\n",
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="redaksjonelle-data.json"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}
