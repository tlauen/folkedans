"use server";
import { requireEditor } from "@/lib/auth";
import { saveOwnName } from "@/lib/profile";
import { AppError } from "@/lib/store";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function changeOwnName(data: FormData) {
  const editor = await requireEditor();
  try {
    await saveOwnName(editor.id, data.get("name"));
  } catch (error) {
    redirect(
      "/profil?feil=" +
        encodeURIComponent(
          error instanceof AppError
            ? error.message
            : "Namnet kunne ikkje lagrast.",
        ),
    );
  }
  revalidatePath("/", "layout");
  redirect("/profil?lagra=1");
}
