import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { voteSourceLink } from "@/lib/source-link-votes";
import { AppError } from "@/lib/store";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};
export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...headers,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      throw new AppError("Send røysta som JSON.", 415);
    const reader = request.body?.getReader();
    if (!reader) throw new AppError("Røysta manglar.");
    const decoder = new TextDecoder();
    let size = 0,
      body = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        throw new AppError("Røysta er for stor.", 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    let input;
    try {
      input = JSON.parse(body);
    } catch {
      throw new AppError("Røysta har feil format.");
    }
    const result = await voteSourceLink(
      input,
      request.headers.get("x-vercel-forwarded-for") ||
        request.headers.get("x-forwarded-for") ||
        "local",
    );
    revalidateTag("source-votes:" + result.bin, { expire: 0 });
    const { bin, ...publicResult } = result;
    return NextResponse.json(publicResult, { headers });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof AppError
            ? error.message
            : "Røysta kunne ikkje lagrast. Prøv igjen.",
      },
      { status: error instanceof AppError ? error.status : 503, headers },
    );
  }
}
