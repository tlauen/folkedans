import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { redirect } from "next/navigation";
import { configured } from "./db";
import { editorFor, AppError } from "./store";
let instance: ReturnType<typeof createNeonAuth> | undefined;
export function authServer() {
  if (!configured())
    throw new AppError("Innlogginga er ikkje ferdig kopla til enno.", 503);
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return instance;
}
export async function currentEditor() {
  if (!configured()) return null;
  const { data } = await authServer().getSession();
  if (!data?.user?.email || !data.user.emailVerified) return null;
  return editorFor(data.user.email);
}
export async function requireEditor() {
  const user = await currentEditor();
  if (!user) redirect("/logg-inn");
  return user;
}
