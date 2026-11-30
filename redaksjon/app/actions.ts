"use server";
import { cookies, headers } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { currentEditor, requireEditor } from "@/lib/auth";
import {
  createProposal,
  review,
  incorporate,
  undo,
  saveEditor,
  AppError,
} from "@/lib/store";
import { mayEdit, type Kind } from "@/lib/domain";
async function safe<T>(work: () => Promise<T>) {
  try {
    return { ok: true as const, value: await work() };
  } catch (e) {
    return {
      ok: false as const,
      error:
        e instanceof AppError
          ? e.message
          : "Handlinga kunne ikkje lagrast. Prøv igjen seinare.",
    };
  }
}
export async function sendProposal(input: unknown, direct = false) {
  return safe(async () => {
    const user = direct ? await requireEditor() : null;
    const h = await headers();
    const key =
      h.get("x-vercel-forwarded-for") || h.get("x-forwarded-for") || "local";
    const result = await createProposal(input, user?.email || null, key);
    if (!direct)
      (await cookies()).set("sak_" + result.id, result.follow, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/bidra/sak/" + result.id,
        maxAge: 60 * 60 * 24 * 30,
      });
    revalidatePath("/framlegg");
    revalidatePath("/publisering");
    return { id: result.id };
  });
}
export async function decide(data: FormData) {
  const user = await requireEditor();
  const id = String(data.get("id"));
  const result = await safe(() =>
    review(
      id,
      user.email,
      String(data.get("status")),
      String(data.get("decision") || ""),
    ),
  );
  revalidatePath("/framlegg");
  revalidatePath("/publisering");
  redirect(
    "/framlegg/" +
      id +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}
export async function takeIntoRegister(data: FormData) {
  const user = await requireEditor();
  const id = String(data.get("id"));
  const result = await safe(() => incorporate(id, user.email));
  revalidateTag("archive-publication-pending", { expire: 0 });
  revalidatePath("/api/publication/pending");
  revalidatePath("/register");
  revalidatePath("/framlegg");
  revalidatePath("/publisering");
  redirect(
    "/framlegg/" +
      id +
      (result.ok
        ? "?publisering=1"
        : "?feil=" + encodeURIComponent(result.error)),
  );
}
export async function undoDecision(data: FormData) {
  const user = await requireEditor();
  const id = String(data.get("id"));
  const result = await safe(() =>
    undo(id, user.email, String(data.get("reason") || "")),
  );
  revalidateTag("archive-publication-pending", { expire: 0 });
  revalidatePath("/api/publication/pending");
  revalidatePath("/register");
  revalidatePath("/framlegg");
  redirect(
    "/framlegg/" +
      id +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}
export async function changeEditor(data: FormData) {
  const user = await requireEditor();
  const result = await safe(() =>
    saveEditor(user.email, {
      email: String(data.get("email") || ""),
      name: String(data.get("name") || ""),
      domains: data.getAll("domains") as Kind[],
      can_publish: data.get("can_publish") === "on",
      active: data.get("active") === "on",
    }),
  );
  revalidatePath("/redaktorar");
  redirect(
    "/redaktorar" +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}
