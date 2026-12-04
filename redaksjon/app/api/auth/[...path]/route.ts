import { NextRequest, NextResponse } from "next/server";
import { authServer } from "@/lib/auth";
import { readProfileJson } from "@/lib/profile-http";
import { emailChangeCookie, mayUseEmailChange } from "@/lib/profile";
import { editorFor, AppError } from "@/lib/store";
export const dynamic = "force-dynamic";
async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const path = "/" + (await context.params).path.join("/");
    let forwardedRequest = request;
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
      const body =
        path === "/email-otp/send-verification-otp" ||
        path === "/sign-in/email-otp"
          ? await readProfileJson(request)
          : {};
      if (
        path === "/email-otp/send-verification-otp" ||
        path === "/sign-in/email-otp"
      ) {
        const forwardedHeaders = new Headers(request.headers);
        forwardedHeaders.delete("content-length");
        forwardedRequest = new NextRequest(request.url, {
          method: request.method,
          headers: forwardedHeaders,
          body: JSON.stringify(body),
        });
      }
      if (
        path === "/email-otp/send-verification-otp" &&
        body.type !== "sign-in"
      )
        return NextResponse.json(
          { error: { message: "Denne kodetypen er ikkje tilgjengeleg." } },
          { status: 400 },
        );
      const invited =
        typeof body.email === "string" ? await editorFor(body.email) : null;
      let changingEmail = false;
      if (typeof body.email === "string" && !invited) {
        const { data } = await authServer().getSession({
          query: { disableCookieCache: "true" },
        });
        changingEmail =
          Boolean(data?.user?.emailVerified) &&
          (await mayUseEmailChange(
            request.cookies.get(emailChangeCookie)?.value,
            body.email,
            data?.user?.email,
          ));
      }
      if (typeof body.email === "string" && !changingEmail && !invited) {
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
    return handler(forwardedRequest, context);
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
