"use server";
import { createMelody, saveInstrument } from "@/lib/melody-create";
import { requireEditor } from "@/lib/auth";
import {
  uploadMelody,
  approveMelody,
  setMelodyTempo,
  reviewMelodyFeedback,
} from "@/lib/melodies";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/store";
const field = (data: FormData, name: string) => String(data.get(name) || "");
function message(error: unknown) {
  return error instanceof AppError
    ? error.message
    : "Endringa kunne ikkje lagrast.";
}
async function refresh(id: string, error?: unknown, preview?: string) {
  revalidateTag("melodies", { expire: 0 });
  revalidatePath("/melodiar");
  revalidatePath("/folkedans/framlegg");
  revalidatePath("/folkedans/historikk");
  revalidatePath("/melodiar/" + id);
  const query = new URLSearchParams(
    error
      ? { feil: message(error) }
      : { lagra: "1", ...(preview ? { preview } : {}) },
  );
  redirect("/melodiar/" + encodeURIComponent(id) + "?" + query);
}
export async function uploadMusicXml(data: FormData) {
  const user = await requireEditor("folkedans"),
    id = field(data, "id");
  let error: unknown, revision: string | undefined;
  try {
    const file = data.get("file");
    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > 500000 ||
      !/^.*\.(?:musicxml|xml)$/i.test(file.name)
    )
      throw new AppError(
        "Vel ei ukomprimert MusicXML-fil på høgst 500 kB (.musicxml eller .xml).",
      );
    revision = await uploadMelody(
      user.email,
      id,
      await file.text(),
      field(data, "reason"),
      Number(data.get("version")),
    );
  } catch (e) {
    error = e;
  }
  await refresh(id, error, revision);
}
export async function approveMusicXml(data: FormData) {
  const user = await requireEditor("folkedans"),
    id = field(data, "id");
  let error: unknown;
  try {
    if (data.get("listened") !== "on")
      throw new AppError("Prøvelytt til versjonen før du godkjenner.");
    await approveMelody(
      user.email,
      id,
      field(data, "revision"),
      Number(data.get("version")),
    );
  } catch (e) {
    error = e;
  }
  await refresh(id, error);
}
export async function saveMelodyTempo(data: FormData) {
  const user = await requireEditor("folkedans"),
    id = field(data, "id");
  let error: unknown;
  try {
    await setMelodyTempo(
      user.email,
      id,
      Number(data.get("tempo")),
      Number(data.get("version")),
    );
  } catch (e) {
    error = e;
  }
  await refresh(id, error);
}
export async function decideMelodyFeedback(data: FormData) {
  const user = await requireEditor("folkedans"),
    id = field(data, "track_id");
  let error: unknown;
  try {
    await reviewMelodyFeedback(
      user.email,
      field(data, "id"),
      field(data, "status"),
      field(data, "decision"),
    );
    revalidateTag("melody-feedback", { expire: 0 });
  } catch (e) {
    error = e;
  }
  if (field(data, "return_to") === "/folkedans/framlegg") {
    revalidatePath("/folkedans/framlegg");
    revalidatePath("/folkedans/historikk");
    revalidatePath("/melodiar/" + id);
    redirect(
      "/folkedans/framlegg?" +
        new URLSearchParams(error ? { feil: message(error) } : { lagra: "1" }),
    );
  }
  await refresh(id, error);
}

export async function createMelodyAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let fail = "",
    created: { id: string; revision: string } | undefined;
  try {
    const file = data.get("file");
    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > 500000 ||
      !/^.*\.(xml|musicxml)$/i.test(file.name)
    )
      throw new AppError("Vel ei ukomprimert MusicXML-fil på høgst 500 kB.");
    created = await createMelody(
      user.email,
      {
        ...Object.fromEntries(
          [
            "row_id",
            "title",
            "variant",
            "source_label",
            "source_url",
            "contributor",
            "instrument",
            "reason",
            "group_id",
          ].map((k) => [k, field(data, k)]),
        ),
        tempo: Number(data.get("tempo")),
        beat_unit: Number(data.get("beat_unit")),
        generation:
          field(data, "generation_type") === "ai"
            ? {
                date: field(data, "generation_date"),
                agent: field(data, "generation_agent"),
              }
            : null,
      },
      await file.text(),
    );
  } catch (e) {
    fail = message(e);
  }
  if (created) {
    revalidatePath("/melodiar");
    redirect("/melodiar/" + created.id + "?preview=" + created.revision);
  }
  redirect(
    "/melodiar/ny?" +
      new URLSearchParams({ feil: fail, rad: field(data, "row_id") }),
  );
}
export async function saveInstrumentAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let error: unknown;
  try {
    await saveInstrument(
      user.email,
      field(data, "id"),
      field(data, "instrument"),
    );
  } catch (e) {
    error = e;
  }
  await refresh(field(data, "id"), error);
}
