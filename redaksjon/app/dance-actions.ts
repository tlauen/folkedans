"use server";
import { z } from "zod";
import { requireEditor } from "@/lib/auth";
import {
  proposeDance,
  decideDance,
  syncDanceSource,
  linkDanceMelody,
  setGoogleEnabled,
} from "@/lib/dances";
import { danceFields, categoryInput } from "@/lib/dance-input";
import { mayPublishMelodies } from "@/lib/domain";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/store";
const field = (d: FormData, k: string) => String(d.get(k) || "");
function error(e: unknown) {
  return e instanceof AppError
    ? e.message
    : "Handlinga kunne ikkje fullførast. Kontroller felta og prøv igjen.";
}
export async function proposeDanceAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let fail = "";
  try {
    await proposeDance(user.email, {
      row_id: field(data, "id") || undefined,
      category: field(data, "category"),
      base_version: Number(data.get("version")),
      data: Object.fromEntries(danceFields.map((k) => [k, field(data, k)])),
      reason: field(data, "reason"),
      action: field(data, "action"),
    });
  } catch (e) {
    fail = error(e);
  }
  revalidatePath("/folkedans/lister");
  revalidatePath("/folkedans/framlegg");
  redirect(
    "/folkedans/lister?" +
      new URLSearchParams({
        ...(fail ? { feil: fail } : { lagra: "1" }),
        kategori: field(data, "category"),
      }),
  );
}
export async function decideDanceAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let fail = "";
  try {
    await decideDance(
      user.email,
      field(data, "id"),
      field(data, "status"),
      field(data, "decision"),
      field(data, "target") || undefined,
    );
  } catch (e) {
    fail = error(e);
  }
  revalidatePath("/folkedans/lister");
  revalidatePath("/folkedans/framlegg");
  revalidatePath("/folkedans/historikk");
  redirect(
    "/folkedans/framlegg?" +
      new URLSearchParams(fail ? { feil: fail } : { lagra: "1" }),
  );
}
export async function importGoogleAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let fail = "";
  try {
    if (!mayPublishMelodies(user))
      throw new AppError(
        "Du treng godkjenningsrett for å hente Google-bidrag.",
        403,
      );
    await syncDanceSource(categoryInput.parse(field(data, "category")));
  } catch (e) {
    fail = error(e);
  }
  revalidatePath("/folkedans/lister");
  revalidatePath("/folkedans/framlegg");
  redirect(
    "/folkedans/lister?" +
      new URLSearchParams({
        ...(fail ? { feil: fail } : { henta: "1" }),
        kategori: field(data, "category"),
      }),
  );
}
export async function linkDanceAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let fail = "";
  try {
    await linkDanceMelody(
      user.email,
      field(data, "row_id"),
      field(data, "group_id"),
      field(data, "remove") === "1",
    );
  } catch (e) {
    fail = error(e);
  }
  revalidatePath("/folkedans/lister");
  revalidatePath("/folkedans/historikk");
  redirect(
    "/folkedans/lister?" +
      new URLSearchParams({
        ...(fail ? { feil: fail } : { lagra: "1" }),
        kategori: field(data, "category"),
      }),
  );
}
export async function toggleGoogleAction(data: FormData) {
  const user = await requireEditor("folkedans");
  let fail = "";
  try {
    await setGoogleEnabled(
      user.email,
      field(data, "category"),
      field(data, "enabled") === "1",
    );
  } catch (e) {
    fail = error(e);
  }
  revalidatePath("/folkedans/lister");
  redirect(
    "/folkedans/lister?" +
      new URLSearchParams({
        ...(fail ? { feil: fail } : { lagra: "1" }),
        kategori: field(data, "category"),
      }),
  );
}

// Return per-row results: one invalid row must not discard the other edits.
export async function saveDanceGridAction(payload: unknown) {
  const user = await requireEditor("folkedans");
  const parsed = z
    .object({
      reason: z.string().trim().min(3).max(2000),
      rows: z
        .array(
          z.object({
            id: z.uuid(),
            version: z.number().int().min(0),
            category: categoryInput,
            request_key: z.uuid(),
            data: z.record(z.string(), z.string().max(8000)),
          }),
        )
        .min(1)
        .max(50),
    })
    .safeParse(payload);
  if (!parsed.success || JSON.stringify(payload).length > 500000)
    return {
      results: [],
      error: "Kontroller grunngjevinga, eller send færre endringar om gongen.",
    };
  const results: { id: string; ok: boolean; error?: string }[] = [];
  for (const row of parsed.data.rows) {
    try {
      await proposeDance(user.email, {
        row_id: row.version ? row.id : undefined,
        base_version: row.version,
        category: row.category,
        data: row.data,
        request_key: row.request_key,
        reason: parsed.data.reason,
      });
      results.push({ id: row.id, ok: true });
    } catch (e) {
      results.push({ id: row.id, ok: false, error: error(e) });
    }
  }
  revalidatePath("/folkedans/framlegg");
  return { results, error: "" };
}
