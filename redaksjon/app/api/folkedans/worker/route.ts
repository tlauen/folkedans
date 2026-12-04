import { publicationIdentity } from "@/lib/github-identity";
import {
  danceSources,
  syncDanceSource,
  recordDancePublication,
} from "@/lib/dances";
import { NextResponse } from "next/server";
import { AppError } from "@/lib/store";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    await publicationIdentity(request, "folkedans");
    const body = await request.json();
    if (body.operation === "published") {
      await recordDancePublication(
        String(body.revision || ""),
        String(body.commit || ""),
      );
      return NextResponse.json({ ok: true });
    }
    const { category } = body;
    if (!(await danceSources()).some((s) => s.category === category))
      throw new AppError("Ukjend liste.");
    return NextResponse.json(await syncDanceSource(category));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof AppError ? e.message : "Innlesinga feila." },
      { status: e instanceof AppError ? e.status : 500 },
    );
  }
}
