"use server";
import { headers } from "next/headers";
import { createSiteFeedback } from "@/lib/site-content";
import { AppError } from "@/lib/store";
export async function sendPageFeedback(
  previous: { message: string; ok: boolean },
  data: FormData,
) {
  try {
    const h = await headers();
    const get = (k: string) => String(data.get(k) || "");
    await createSiteFeedback(
      {
        submission_id: get("submission_id"),
        path: get("path"),
        target_id: get("target_id"),
        comment: get("comment"),
        contact_name: get("contact_name"),
        contact_email: get("contact_email"),
        wants_credit: data.has("wants_credit"),
      },
      h.get("x-vercel-forwarded-for") || h.get("x-forwarded-for") || "local",
    );
    return {
      ok: true,
      message: "Takk! Tilbakemeldinga er send til redaksjonen.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof AppError
          ? error.message
          : "Tilbakemeldinga kunne ikkje sendast. Prøv igjen.",
    };
  }
}
