import { NextRequest, NextResponse } from "next/server";
import { authServer } from "@/lib/auth";
import { completeEmailChange, emailChangeCookie } from "@/lib/profile";
import { AppError } from "@/lib/store";
import { requireProfileOrigin, profileError } from "@/lib/profile-http";
export async function POST(req: NextRequest) {
  try {
    requireProfileOrigin(req);
    const { data } = await authServer().getSession({
      query: { disableCookieCache: "true" },
    });
    if (!data?.user?.email)
      throw new AppError("Stadfest den nye adressa først.", 401);
    await completeEmailChange(
      req.cookies.get(emailChangeCookie)?.value,
      data.user.email,
      Boolean(data.user.emailVerified),
    );
    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(emailChangeCookie, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return profileError(error);
  }
}
