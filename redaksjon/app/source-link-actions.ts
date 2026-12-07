"use server";
import { requireEditor } from "@/lib/auth";
import { saveSourceLink } from "@/lib/source-links";
import { AppError } from "@/lib/store";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
export async function updateSourceLink(data: FormData) {
  const user = await requireEditor("balladearkivet");
  let bin = "",
    error = "";
  try {
    bin = await saveSourceLink(user.email, {
      id: String(data.get("id") || ""),
      record_id: String(data.get("record_id") || ""),
      version: Number(data.get("version")),
      url: String(data.get("url") || ""),
      scope: String(data.get("scope") || ""),
      status: String(data.get("status") || ""),
      note: String(data.get("note") || ""),
    });
  } catch (e) {
    error =
      e instanceof AppError
        ? e.message
        : "Koplinga kunne ikkje lagrast. Prøv igjen.";
  }
  revalidateTag("public-source-links", { expire: 0 });
  revalidatePath("/kjeldekoplingar");
  const q = bin || String(data.get("bin") || "");
  redirect(
    "/kjeldekoplingar?status=all&q=" +
      encodeURIComponent(q) +
      (error ? "&feil=" + encodeURIComponent(error) : "&lagra=1"),
  );
}
