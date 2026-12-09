import { randomUUID, createHash } from "node:crypto";
import { z } from "zod";
import { transaction } from "./db.ts";
import { AppError } from "./store.ts";
import { mayAccessSite, mayPublishMelodies, type Editor } from "./domain.ts";
import { readMusicXml } from "./musicxml.ts";
const input = z.object({
  row_id: z.uuid(),
  title: z.string().trim().min(1).max(250),
  variant: z.string().trim().max(150),
  source_label: z.string().trim().min(1).max(500),
  source_url: z.union([
    z.literal(""),
    z.url().refine((v) => /^https?:\/\//.test(v)),
  ]),
  contributor: z.string().trim().min(1).max(150),
  tempo: z.number().int().min(40).max(240),
  beat_unit: z.number().positive().max(8),
  instrument: z.enum(["piano", "violin"]),
  reason: z.string().trim().min(3).max(2000),
  group_id: z.string().max(150).optional(),
  generation: z
    .object({
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .refine(
          (v) =>
            Number.isFinite(Date.parse(v)) &&
            new Date(v).toISOString().slice(0, 10) === v,
        ),
      agent: z.string().trim().min(1).max(150),
    })
    .nullable()
    .optional(),
});
export async function createMelody(email: string, raw: unknown, xml: string) {
  const parsed = input.safeParse(raw);
  if (!parsed.success)
    throw new AppError(
      "Kontroller tittel, kjelde, bidragsytar, tempo og slageining.",
    );
  const v = parsed.data;
  let score;
  try {
    score = readMusicXml(xml, v.tempo, v.beat_unit);
  } catch (e) {
    throw new AppError(e instanceof Error ? e.message : "Ugyldig MusicXML.");
  }
  return transaction(async (db) => {
    const user = (
      await db.query<Editor>(
        "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
        [email],
      )
    ).rows[0];
    if (!user || !mayAccessSite(user, "folkedans"))
      throw new AppError("Ingen tilgang.", 403);
    if (
      !(
        await db.query(
          "SELECT id FROM dance_rows WHERE id=$1 AND active FOR SHARE",
          [v.row_id],
        )
      ).rows[0]
    )
      throw new AppError("Vel ei eksisterande listerad først.");
    if (
      v.group_id &&
      !(
        await db.query("SELECT id FROM melody_tracks WHERE group_id=$1", [
          v.group_id,
        ])
      ).rows[0]
    )
      throw new AppError("Vel ei kjend melodigruppe.");
    const id = "melodi-" + randomUUID(),
      group = v.group_id || id,
      revision = randomUUID(),
      hash = createHash("sha256").update(score.xml).digest("hex");
    await db.query(
      "INSERT INTO melody_tracks(id,title,variant,group_id,beat_unit,tempo,active_revision,instrument,source_label,source_url,contributor,generation) VALUES($1,$2,$3,$4,$5,$6,NULL,$7,$8,$9,$10,$11)",
      [
        id,
        v.title,
        v.variant,
        group,
        v.beat_unit,
        v.tempo,
        v.instrument,
        v.source_label,
        v.source_url,
        v.contributor,
        JSON.stringify(v.generation || null),
      ],
    );
    await db.query(
      "INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,reason,base_version,created_by) VALUES($1,$2,$3,$4,$5,'draft',$6,1,$7)",
      [
        revision,
        id,
        score.xml,
        hash,
        JSON.stringify(score.song),
        v.reason,
        user.id,
      ],
    );
    await db.query(
      "INSERT INTO dance_melody_links VALUES($1,$2) ON CONFLICT DO NOTHING",
      [v.row_id, group],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,note,after_state) VALUES($1,'MusicXML lasta opp',$2,$3)",
      [
        user.id,
        v.reason,
        JSON.stringify({
          track_id: id,
          revision,
          row_id: v.row_id,
          contributor: v.contributor,
        }),
      ],
    );
    return { id, revision };
  });
}
export async function saveInstrument(
  email: string,
  id: string,
  instrument: string,
) {
  if (!["piano", "violin"].includes(instrument))
    throw new AppError("Vel piano eller fele.");
  await transaction(async (db) => {
    const user = (
      await db.query<Editor>(
        "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
        [email],
      )
    ).rows[0];
    if (!user || !mayPublishMelodies(user))
      throw new AppError("Du treng godkjenningsrett.", 403);
    const before = (
      await db.query("SELECT * FROM melody_tracks WHERE id=$1 FOR UPDATE", [id])
    ).rows[0];
    if (!before) throw new AppError("Ukjend melodi.");
    await db.query(
      "UPDATE melody_tracks SET instrument=$2,version=version+1 WHERE id=$1",
      [id, instrument],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state) VALUES($1,'Standardinstrument endra',$2,$3)",
      [
        user.id,
        JSON.stringify({ track_id: id, instrument: before.instrument }),
        JSON.stringify({ track_id: id, instrument }),
      ],
    );
  });
}
