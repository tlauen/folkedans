import { NextResponse } from "next/server";
import { currentEditor } from "@/lib/auth";
import {
  beginEmailChange,
  emailChangeCookie,
  emailChangeSeconds,
} from "@/lib/profile";
import { AppError } from "@/lib/store";
import {
  requireProfileOrigin,
  readProfileJson,
  profileError,
} from "@/lib/profile-http";
export async function POST(req: Request) {
  try {
    requireProfileOrigin(req);
    const editor = await currentEditor();
    if (!editor) throw new AppError("Logg inn før du byter adresse.", 401);
    const input = await readProfileJson(req);
    const result = await beginEmailChange(editor.id, editor.email, input.email);
    const response = NextResponse.json(
      { email: result.email },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(emailChangeCookie, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: emailChangeSeconds,
    });
    return response;
  } catch (error) {
    return profileError(error);
  }
}
