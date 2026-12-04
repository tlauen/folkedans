import { AppError } from "./store";
import { NextResponse } from "next/server";
export function requireProfileOrigin(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin)
    throw new AppError("Ugyldig opphav.", 403);
}
export async function readProfileJson(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new AppError("Send profilen som JSON.", 415);
  const reader = req.body?.getReader();
  if (!reader) throw new AppError("Meldinga manglar.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) {
      await reader.cancel();
      throw new AppError("Meldinga er for stor.", 413);
    }
    chunks.push(value);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw Error("Not an object");
    return value as Record<string, unknown>;
  } catch {
    throw new AppError("Meldinga har feil format.");
  }
}
export function profileError(error: unknown) {
  return NextResponse.json(
    {
      error:
        error instanceof AppError
          ? error.message
          : "Profilen kunne ikkje oppdaterast. Prøv igjen.",
    },
    {
      status: error instanceof AppError ? error.status : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
