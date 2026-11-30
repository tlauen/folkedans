import { NextRequest, NextResponse } from "next/server";
import { authServer } from "@/lib/auth";
import { editorFor, AppError } from "@/lib/store";
export const dynamic = "force-dynamic";
async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const path = "/" + (await context.params).path.join("/");
    const allowed: Record<string, string[]> = {
      "/get-session": ["GET"],
      "/email-otp/send-verification-otp": ["POST"],
      "/sign-in/email-otp": ["POST"],
      "/sign-out": ["POST"],
    };
    if (!allowed[path]?.includes(request.method))
      return NextResponse.json(
        { error: { message: "Denne innloggingsmåten er ikkje tilgjengeleg." } },
        { status: 404 },
      );
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      if (!origin || origin !== new URL(request.url).origin)
        return NextResponse.json(
          { error: { message: "Ugyldig opphav." } },
          { status: 403 },
        );
      if (request.nextUrl.pathname.includes("/sign-up"))
        return NextResponse.json(
          { error: { message: "Tilgang må givast av administrator." } },
          { status: 403 },
        );
      let body: Record<string, unknown> = {};
      try {
        body = await request.clone().json();
      } catch {
        /* SDK validerer dei andre meldingstypane. */
      }
      if (typeof body.email === "string" && !(await editorFor(body.email))) {
        if (request.nextUrl.pathname.includes("send-verification-otp"))
          return NextResponse.json({ success: true });
        return NextResponse.json(
          {
            error: {
              message: "Koden er ugyldig eller tilgangen er ikkje aktiv.",
            },
          },
          { status: 401 },
        );
      }
    }
    const handlers = authServer().handler();
    const method = request.method as keyof typeof handlers;
    const handler = handlers[method];
    if (!handler) return new NextResponse(null, { status: 405 });
    return handler(request, context);
  } catch (error) {
    return NextResponse.json(
      {
        error: {
          message:
            error instanceof AppError
              ? error.message
              : "Innlogginga kunne ikkje gjennomførast.",
        },
      },
      { status: error instanceof AppError ? error.status : 503 },
    );
  }
}
export const GET = handle,
  POST = handle,
  PUT = handle,
  PATCH = handle,
  DELETE = handle;
