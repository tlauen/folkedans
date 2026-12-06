import { NextResponse } from "next/server";
import { createSiteFeedback } from "@/lib/site-content";
import { AppError } from "@/lib/store";
import { melodyHeaders, melodyError } from "@/lib/melody-http";
export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...melodyHeaders,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
export async function POST(req: Request) {
  try {
    if (!process.env.DATABASE_URL)
      throw new AppError(
        "Tilbakemeldingstenesta er ikkje kopla til enno.",
        503,
      );
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      throw new AppError("Send tilbakemeldinga som JSON.", 415);
    // Bound the body even when Content-Length is absent or untrusted.
    const reader = req.body?.getReader();
    let size = 0,
      body = "";
    const decoder = new TextDecoder();
    if (!reader) throw new AppError("Tilbakemeldinga manglar.");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24000) {
        await reader.cancel();
        throw new AppError("Tilbakemeldinga er for stor.", 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    let input;
    try {
      input = JSON.parse(body);
    } catch {
      throw new AppError("Tilbakemeldinga har feil format.");
    }
    const key =
      req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-forwarded-for") ||
      "local";
    const id = await createSiteFeedback(input, key);
    return NextResponse.json({ id }, { status: 201, headers: melodyHeaders });
  } catch (error) {
    return melodyError(
      error instanceof AppError
        ? error
        : new AppError(
            "Tilbakemeldingstenesta er ikkje tilgjengeleg. Prøv igjen seinare.",
            503,
          ),
    );
  }
}
