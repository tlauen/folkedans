"use server";
import { requireEditor } from "@/lib/auth";
import { saveContent, decideSiteFeedback } from "@/lib/site-content";
import { AppError } from "@/lib/store";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
const value = (d: FormData, k: string) => String(d.get(k) || "");
export async function saveContentAction(data: FormData) {
  const user = await requireEditor();
  let error = "";
  try {
    await saveContent(user.email, {
      path: value(data, "path"),
      id: value(data, "id"),
      version: Number(data.get("version")),
      html: value(data, "html"),
      reason: value(data, "reason"),
      publish: value(data, "operation") === "publish",
    });
    revalidateTag("site-content", { expire: 0 });
  } catch (e) {
    error =
      e instanceof AppError
        ? e.message
        : "Endringa kunne ikkje lagrast. Prøv igjen.";
  }
  revalidatePath("/sideinnhald");
  redirect(
    "/sideinnhald?" +
      new URLSearchParams({
        side: value(data, "path"),
        site: value(data, "site"),
        ...(error ? { feil: error } : { lagra: "1" }),
      }),
  );
}
export async function decideSiteFeedbackAction(data: FormData) {
  const user = await requireEditor();
  let error = "";
  try {
    await decideSiteFeedback(
      user.email,
      value(data, "id"),
      value(data, "status"),
      value(data, "decision"),
    );
  } catch (e) {
    error =
      e instanceof AppError ? e.message : "Vurderinga kunne ikkje lagrast.";
  }
  revalidatePath("/sideinnhald");
  redirect(
    "/sideinnhald?" +
      new URLSearchParams({
        site: value(data, "site"),
        ...(value(data, "path") ? { side: value(data, "path") } : {}),
        ...(error ? { feil: error } : { lagra: "1" }),
      }),
  );
}
