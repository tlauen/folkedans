import { rows, transaction } from "./db.ts";
import { AppError } from "./store.ts";
import { mayPublish, mayAccessSite, type Editor } from "./domain.ts";
import ballads from "../data/lydballadar.json" with { type: "json" };
export { ballads as audioBallads };
export type Recording = {
  id: string;
  title: string;
  singer: string;
  place: string;
  tsb: string;
  source_tsb: string;
  file_url: string;
  source_url: string;
  source_page: string;
  source_name: string;
  sha256: string;
  bytes: number;
  active: boolean;
  reviewed: boolean;
  ballad_url: string;
  record_url: string;
  note: string;
  version: number;
};
export async function audioSettings() {
  return (
    await rows<{ enabled: boolean; version: number }>(
      "SELECT enabled,version FROM audio_settings WHERE id=1",
    )
  )[0];
}
export async function audioRecordings() {
  return rows<Recording>(
    "SELECT * FROM audio_recordings ORDER BY title,singer,id",
  );
}
export async function publicAudio() {
  const settings = await audioSettings();
  if (!settings?.enabled)
    return { enabled: false, recordings: [], ballads: [] };
  const recordings = await rows<Recording>(
    "SELECT * FROM audio_recordings WHERE active ORDER BY title,singer,id",
  );
  return {
    enabled: true,
    recordings: recordings.map((r) => ({
      id: r.id,
      title: r.title,
      singer: r.singer,
      place: r.place,
      tsb: r.tsb,
      source_tsb: r.source_tsb,
      file_url: r.file_url,
      source_url: r.source_url,
      source_page: r.source_page,
      source_name: r.source_name,
      reviewed: r.reviewed,
      ballad_url: r.ballad_url,
      record_url: r.record_url,
      note: r.note,
    })),
    ballads: ballads.filter(
      (b) =>
        b.audio_only &&
        recordings.some(
          (r) => r.tsb === b.tsb && (!r.ballad_url || r.ballad_url === b.url),
        ),
    ),
  };
}
export async function saveAudioSettings(
  email: string,
  enabled: boolean,
  version: number,
) {
  await transaction(async (db) => {
    const user = (
      await db.query<Editor>(
        "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
        [email],
      )
    ).rows[0];
    if (
      !user ||
      user.role !== "admin" ||
      !mayAccessSite(user, "balladearkivet")
    )
      throw new AppError(
        "Berre administrator kan slå lydtillegget av og på.",
        403,
      );
    const result = await db.query(
      "UPDATE audio_settings SET enabled=$1,version=version+1,updated_at=now() WHERE id=1 AND version=$2",
      [enabled, version],
    );
    if (result.rowCount !== 1)
      throw new AppError("Innstillinga er endra. Last sida på nytt.", 409);
    await db.query("INSERT INTO audit(actor_id,event,note) VALUES($1,$2,$3)", [
      user.id,
      enabled ? "Lydtillegg slått på" : "Lydtillegg slått av",
      "Offentleg lydvising, lydkoplingar og sider med berre lyd.",
    ]);
  });
}
export async function saveRecording(
  email: string,
  input: {
    id: string;
    version: number;
    tsb: string;
    active: boolean;
    ballad_url: string;
    record_url: string;
    note: string;
  },
) {
  await transaction(async (db) => {
    const user = (
      await db.query<Editor>(
        "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
        [email],
      )
    ).rows[0];
    if (!user || !mayPublish(user, "source"))
      throw new AppError(
        "Du treng publiseringsrett for kjelder for å endre lydkoplingar.",
        403,
      );
    const tsb = input.tsb.trim().toUpperCase();
    if (!/^[A-F]\d{3}[A-Z]?$/.test(tsb) || !ballads.some((b) => b.tsb === tsb))
      throw new AppError("Vel eit TSB-nummer som finst i registeret.");
    if (
      input.ballad_url &&
      !ballads.some((b) => b.url === input.ballad_url && b.tsb === tsb)
    )
      throw new AppError("Balladen og TSB-nummeret passar ikkje saman.");
    let recordUrl = input.record_url.trim();
    if (recordUrl) {
      if (recordUrl.startsWith("https://folkedans.net/"))
        recordUrl = new URL(recordUrl).pathname;
      const record = (
        await db.query<{ metadata: { tsb: string } }>(
          "SELECT metadata FROM records WHERE url=$1",
          [recordUrl],
        )
      ).rows[0];
      if (!record || record.metadata.tsb !== tsb)
        throw new AppError(
          "Oppskriftslenkja må vise til ei oppskrift med det valde TSB-nummeret.",
        );
      if (input.ballad_url && !recordUrl.startsWith(input.ballad_url))
        throw new AppError(
          "Oppskrifta høyrer ikkje til den valde balladesida.",
        );
      if (input.note.trim().length < 10)
        throw new AppError(
          "Grunngje kvifor opptaket høyrer til akkurat denne oppskrifta.",
        );
    }
    if (input.note.length > 3000) throw new AppError("Merknaden er for lang.");
    const before = (
      await db.query<Recording>(
        "SELECT * FROM audio_recordings WHERE id=$1 FOR UPDATE",
        [input.id],
      )
    ).rows[0];
    if (!before || before.version !== input.version)
      throw new AppError(
        "Opptaket er endra. Last sida på nytt før du lagrar.",
        409,
      );
    const result = await db.query(
      "UPDATE audio_recordings SET tsb=$3,active=$4,ballad_url=$5,record_url=$6,note=$7,reviewed=true,version=version+1,updated_at=now() WHERE id=$1 AND version=$2 RETURNING title",
      [
        input.id,
        input.version,
        tsb,
        input.active,
        input.ballad_url,
        recordUrl,
        input.note.trim(),
      ],
    );
    if (result.rowCount !== 1)
      throw new AppError(
        "Opptaket er endra. Last sida på nytt før du lagrar.",
        409,
      );
    const after = {
      ...before,
      tsb,
      active: input.active,
      ballad_url: input.ballad_url,
      record_url: recordUrl,
      note: input.note.trim(),
      reviewed: true,
      version: before.version + 1,
    };
    await db.query(
      "INSERT INTO audit(actor_id,event,note,before_state,after_state) VALUES($1,$2,$3,$4,$5)",
      [
        user.id,
        "Lydkopling endra",
        result.rows[0].title +
          " · " +
          tsb +
          " · " +
          (input.active ? "synleg" : "skjult") +
          (input.note ? " · " + input.note.trim() : ""),
        { audio: before },
        { audio: after },
      ],
    );
  });
}
