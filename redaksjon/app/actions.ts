"use server";
import { cookies, headers } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { currentEditor, requireEditor } from "@/lib/auth";
import {
  createProposal,
  createRecordFeedback,
  review,
  incorporate,
  undo,
  updateRecordFeedback,
  saveEditor,
  AppError,
} from "@/lib/store";
import { mayEdit, type Kind, type EditorialSite } from "@/lib/domain";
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
    const user = direct ? await requireEditor("balladearkivet") : null;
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
export async function sendRecordFeedback(input: unknown) {
  return safe(async () => {
    const h = await headers();
    const key =
      h.get("x-vercel-forwarded-for") || h.get("x-forwarded-for") || "local";
    return { id: await createRecordFeedback(input, key) };
  });
}
export async function reviewRecordFeedback(data: FormData) {
  await requireEditor("balladearkivet");
  const id = String(data.get("id") || "");
  const result = await safe(() =>
    updateRecordFeedback(
      id,
      String(data.get("status") || ""),
      String(data.get("decision") || ""),
    ),
  );
  revalidatePath("/framlegg");
  redirect(
    "/framlegg" +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}
export async function decide(data: FormData) {
  const user = await requireEditor("balladearkivet");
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
  const user = await requireEditor("balladearkivet");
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
  const user = await requireEditor("balladearkivet");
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
      sites: data.getAll("sites") as EditorialSite[],
      can_publish_folkedans: data.get("can_publish_folkedans") === "on",
      active: data.get("active") === "on",
    }),
  );
  revalidatePath("/redaktorar");
  redirect(
    "/redaktorar" +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}

export async function toggleAudio(data: FormData) {
  const user = await requireEditor("balladearkivet");
  const { saveAudioSettings } = await import("@/lib/audio");
  const result = await safe(() =>
    saveAudioSettings(
      user.email,
      data.get("enabled") === "true",
      Number(data.get("version")),
    ),
  );
  revalidateTag("public-audio", { expire: 0 });
  revalidatePath("/lydopptak");
  redirect(
    "/lydopptak" +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}
export async function updateRecording(data: FormData) {
  const user = await requireEditor("balladearkivet");
  const { saveRecording } = await import("@/lib/audio");
  const result = await safe(() =>
    saveRecording(user.email, {
      id: String(data.get("id")),
      version: Number(data.get("version")),
      tsb: String(data.get("tsb") || ""),
      active: data.get("active") === "on",
      ballad_url: String(data.get("ballad_url") || ""),
      record_url: String(data.get("record_url") || ""),
      note: String(data.get("note") || ""),
    }),
  );
  revalidateTag("public-audio", { expire: 0 });
  revalidatePath("/lydopptak");
  redirect(
    "/lydopptak" +
      (result.ok ? "?lagra=1" : "?feil=" + encodeURIComponent(result.error)),
  );
}
