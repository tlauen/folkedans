import { createHash, randomUUID } from "node:crypto";
import { rows, transaction } from "./db.ts";
import { mayPublishMelodies, type Editor } from "./domain.ts";
import { AppError } from "./store.ts";
import { readMusicXml, type MelodyData } from "./musicxml.ts";
import { melodyFeedbackInput } from "./melody-input.ts";
import baseTracks from "../data/melodiar.json" with { type: "json" };
import type { PoolClient } from "pg";
import scansions from "../data/skandering.json" with { type: "json" };
export { baseTracks };
export type MelodyTrack = {
  id: string;
  title: string;
  variant: string;
  group_id: string;
  beat_unit: number;
  tempo: number;
  active_revision: string;
  version: number;
  superseded_by?: string | null;
  instrument?: string;
  source_label?: string;
  source_url?: string;
  contributor?: string;
  generation?: { date: string; agent: string } | null;
};
export type MelodyVersion = {
  id: string;
  track_id: string;
  xml: string;
  content_hash: string;
  data: MelodyData;
  status: string;
  reason: string;
  base_version: number;
  created_at: string;
};
export async function melodyTracks(includeSuperseded = false) {
  return rows<MelodyTrack>(
    "SELECT * FROM melody_tracks WHERE ($1::boolean OR superseded_by IS NULL) ORDER BY title,variant,id",
    [includeSuperseded],
  );
}
export async function melodyVersions(id: string) {
  return rows<MelodyVersion>(
    "SELECT * FROM melody_versions WHERE track_id=$1 ORDER BY created_at DESC,id",
    [id],
  );
}
export async function activeMelody(id: string) {
  const base = baseTracks.find((t) => t.id === id);
  if (!base && !process.env.DATABASE_URL)
    throw new AppError("Melodien finst ikkje.", 404);
  if (!process.env.DATABASE_URL)
    return {
      ...base,
      score_update: null,
      data: readMusicXml(base!.xml, base!.tempo, base!.beat_unit).song,
    };
  const result = await rows<{
    revision: string;
    content_hash: string;
    xml: string;
    tempo: number;
    beat_unit: number;
    data: MelodyData;
    instrument: string;
    score_updated_at: string;
    score_updated_by: string | null;
  }>(
    "SELECT v.id AS revision,v.content_hash,v.xml,t.tempo,t.beat_unit,t.instrument,v.data,v.created_at AS score_updated_at,e.name AS score_updated_by FROM melody_tracks t JOIN melody_versions v ON v.id=t.active_revision AND v.track_id=t.id LEFT JOIN editors e ON e.id=v.created_by WHERE t.id=$1",
    [id],
  );
  if (!result[0])
    throw new AppError("Melodien er ikkje klargjord i redaksjonen enno.", 503);
  const { score_updated_at, score_updated_by, ...track } = result[0];
  return {
    ...track,
    // Seeded book transcriptions have no uploader. Credit the active file, not a later draft.
    score_update: score_updated_by
      ? { date: score_updated_at, person: score_updated_by }
      : null,
  };
}
export async function publicMelodyVersion(id: string, revision: string) {
  const base = baseTracks.find((t) => t.id === id && t.revision === revision);
  if (base) return { xml: base.xml, content_hash: base.content_hash };
  const result = await rows<MelodyVersion>(
    "SELECT xml,content_hash FROM melody_versions WHERE track_id=$1 AND id=$2 AND status='approved'",
    [id, revision],
  );
  if (!result[0]) throw new AppError("Melodiversjonen finst ikkje.", 404);
  return result[0];
}
async function publishingEditor(db: PoolClient, email: string) {
  const user = (
    await db.query<Editor>(
      "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
      [email],
    )
  ).rows[0];
  if (!user || !mayPublishMelodies(user))
    throw new AppError(
      "Du treng godkjenningsrett i redaksjonen for folkedans.net for å endre melodiar.",
      403,
    );
  return user;
}
export async function createMelodyFeedback(input: unknown, rateKey: string) {
  const parsed = melodyFeedbackInput.safeParse(input);
  if (!parsed.success)
    throw new AppError(
      parsed.error.issues[0]?.message || "Kontroller tilbakemeldinga.",
    );
  const v = parsed.data;
  if (v.scansion) {
    const context = v.scansion;
    const source = scansions.find(
      (s) => s.song_id === context.song_id && s.revision === context.revision,
    );
    const verse = source?.verses.find((n) => n.number === context.verse);
    const base = source?.tracks.find((t) => t.track_id === v.track_id);
    if (
      !verse ||
      !base ||
      verse.track_id !== v.track_id ||
      base.revision !== v.revision ||
      base.content_hash !== v.content_hash ||
      context.beat < verse.start ||
      context.beat > verse.end ||
      (context.beat === verse.end &&
        verse.number !== source!.verses.at(-1)!.number)
    ) {
      throw new AppError(
        "Tilbakemeldinga må gjelde ei kjend skandering og rett vers. Last sida på nytt.",
        409,
      );
    }
  }
  return transaction(async (db) => {
    const version = (
      await db.query<MelodyVersion>(
        "SELECT * FROM melody_versions WHERE track_id=$1 AND id=$2 AND status='approved'",
        [v.track_id, v.revision],
      )
    ).rows[0];
    if (
      !version ||
      version.content_hash !== v.content_hash ||
      v.beat > version.data.duration
    )
      throw new AppError(
        "Tilbakemeldinga må gjelde ein kjend melodiversjon. Last spelaren på nytt.",
        409,
      );
    const bucket = Math.floor(Date.now() / 3600000);
    const key = createHash("sha256")
      .update(process.env.NEON_AUTH_COOKIE_SECRET || "local-melody-test")
      .update("melody-feedback:")
      .update(rateKey)
      .digest("hex");
    const prior = await db.query(
      "SELECT id FROM melody_feedback WHERE submission_id=$1",
      [v.submission_id],
    );
    if (prior.rows[0]) return prior.rows[0].id as string;
    const uses = (
      await db.query<{ uses: number }>(
        "INSERT INTO rate_limits VALUES($1,$2,1) ON CONFLICT(key,bucket) DO UPDATE SET uses=rate_limits.uses+1 RETURNING uses",
        [key, bucket],
      )
    ).rows[0].uses;
    if (uses > 12)
      throw new AppError(
        "Det er sendt mange tilbakemeldingar. Prøv igjen seinare.",
        429,
      );
    await db.query("DELETE FROM rate_limits WHERE bucket<$1", [bucket - 48]);
    const result = await db.query<{ id: string }>(
      `INSERT INTO melody_feedback(track_id,revision,content_hash,rating,tempo,beat,comment,submission_id,scansion)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(submission_id) DO UPDATE SET submission_id=EXCLUDED.submission_id RETURNING id`,
      [
        v.track_id,
        v.revision,
        v.content_hash,
        v.rating,
        v.tempo,
        v.beat,
        v.comment,
        v.submission_id,
        v.scansion ? JSON.stringify(v.scansion) : null,
      ],
    );
    return result.rows[0].id;
  });
}
export async function melodyFeedback(id: string) {
  return rows<{
    id: string;
    revision: string;
    rating: string | null;
    tempo: number | null;
    beat: number;
    comment: string;
    status: string;
    created_at: string;
    decision: string;
  }>(
    "SELECT id,revision,rating,tempo,beat,comment,status,created_at,decision FROM melody_feedback WHERE track_id=$1 AND scansion IS NULL ORDER BY created_at DESC LIMIT 200",
    [id],
  );
}

export async function scansionFeedback(groupId: string) {
  return rows<{
    id: string;
    track_id: string;
    rating: string | null;
    tempo: number | null;
    comment: string;
    status: string;
    decision: string;
    created_at: string;
    scansion: {
      song_id: string;
      revision: string;
      verse: number;
      beat: number;
    };
  }>(
    `SELECT f.id,f.track_id,f.rating,f.tempo,f.comment,f.status,f.decision,f.created_at,f.scansion
     FROM melody_feedback f JOIN melody_tracks t ON t.id=f.track_id
     WHERE t.group_id=$1 AND f.scansion IS NOT NULL ORDER BY f.created_at DESC LIMIT 200`,
    [groupId],
  );
}

/** Public counts for one approved score. Comments and editorial notes stay private. */
export async function publicMelodyFeedback(id: string, revision: string) {
  return transaction(async (db) => {
    const version = await db.query(
      "SELECT id FROM melody_versions WHERE track_id=$1 AND id=$2 AND status='approved'",
      [id, revision],
    );
    if (!version.rows[0])
      throw new AppError("Melodiversjonen finst ikkje.", 404);
    // Aggregate every eligible response, not just the latest 200 editorial rows.
    const result = await db.query<{
      up: number;
      down: number;
      tempo: number | null;
      suggestions: number;
    }>(
      `SELECT count(*) FILTER (WHERE rating='right')::int AS up,
              count(*) FILTER (WHERE rating='wrong')::int AS down,
              tempo, count(*)::int AS suggestions
       FROM melody_feedback
       WHERE track_id=$1 AND revision=$2 AND status<>'rejected' AND scansion IS NULL
       GROUP BY tempo ORDER BY tempo`,
      [id, revision],
    );
    const up = result.rows.reduce((sum, row) => sum + row.up, 0);
    const down = result.rows.reduce((sum, row) => sum + row.down, 0);
    const tempoRows = result.rows.filter((row) => row.tempo !== null);
    const tempoCount = Math.max(0, ...tempoRows.map((row) => row.suggestions));
    const tempos = tempoRows
      .filter((row) => row.suggestions === tempoCount)
      .map((row) => row.tempo!);
    return { id, revision, up, down, tempos, tempo_count: tempoCount };
  });
}
export async function uploadMelody(
  email: string,
  id: string,
  xml: string,
  reason: string,
  baseVersion: number,
) {
  if (reason.trim().length < 3 || reason.length > 2000)
    throw new AppError("Skriv kort kva som er retta i fila.");
  // Validation happens before opening a database transaction. No network or DTD access.
  const base = (
    await rows<MelodyTrack>("SELECT * FROM melody_tracks WHERE id=$1", [id])
  )[0];
  if (!base) throw new AppError("Vel ein kjend melodi.");
  let parsed;
  try {
    parsed = readMusicXml(xml, base.tempo, base.beat_unit);
  } catch (error) {
    throw new AppError(
      error instanceof Error
        ? error.message
        : "MusicXML-fila kunne ikkje lesast.",
    );
  }
  const hash = createHash("sha256").update(parsed.xml).digest("hex");
  return transaction(async (db) => {
    const user = await publishingEditor(db, email);
    const track = (
      await db.query<MelodyTrack>(
        "SELECT * FROM melody_tracks WHERE id=$1 FOR UPDATE",
        [id],
      )
    ).rows[0];
    if (!track || track.version !== baseVersion)
      throw new AppError(
        "Melodien er endra. Last sida på nytt før opplasting.",
        409,
      );
    const revision = randomUUID();
    await db.query(
      "INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,reason,base_version,created_by) VALUES($1,$2,$3,$4,$5,'draft',$6,$7,$8)",
      [
        revision,
        id,
        parsed.xml,
        hash,
        JSON.stringify(parsed.song),
        reason.trim(),
        baseVersion,
        user.id,
      ],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,note,after_state) VALUES($1,'MusicXML lasta opp',$2,$3)",
      [
        user.id,
        reason.trim(),
        JSON.stringify({ track_id: id, revision, content_hash: hash }),
      ],
    );
    return revision;
  });
}
export async function approveMelody(
  email: string,
  id: string,
  revision: string,
  version: number,
) {
  await transaction(async (db) => {
    const user = await publishingEditor(db, email);
    const track = (
      await db.query<MelodyTrack>(
        "SELECT * FROM melody_tracks WHERE id=$1 FOR UPDATE",
        [id],
      )
    ).rows[0];
    if (!track || track.version !== version)
      throw new AppError("Melodien er endra. Last sida på nytt.", 409);
    const next = (
      await db.query<MelodyVersion>(
        "SELECT * FROM melody_versions WHERE id=$1 AND track_id=$2 FOR UPDATE",
        [revision, id],
      )
    ).rows[0];
    if (!next) throw new AppError("Vel ein kjend melodiversjon.");
    if (next.status === "draft" && next.base_version !== version)
      throw new AppError(
        "Denne opplastinga byggjer på ein eldre versjon. Last opp den retta fila på nytt.",
        409,
      );
    await db.query(
      "UPDATE melody_versions SET status='approved',approved_by=$2,approved_at=COALESCE(approved_at,now()) WHERE id=$1",
      [revision, user.id],
    );
    await db.query(
      "UPDATE melody_tracks SET active_revision=$2,version=version+1 WHERE id=$1",
      [id, revision],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state,note) VALUES($1,'Melodiversjon godkjend',$2,$3,$4)",
      [
        user.id,
        JSON.stringify(track),
        JSON.stringify({ track_id: id, revision }),
        next.reason,
      ],
    );
  });
}
export async function setMelodyTempo(
  email: string,
  id: string,
  tempo: number,
  version: number,
) {
  if (!Number.isInteger(tempo) || tempo < 40 || tempo > 160)
    throw new AppError("Tempoet må vere mellom 40 og 160 slag/min.");
  await transaction(async (db) => {
    const user = await publishingEditor(db, email);
    const before = (
      await db.query<MelodyTrack>(
        "SELECT * FROM melody_tracks WHERE id=$1 FOR UPDATE",
        [id],
      )
    ).rows[0];
    if (!before || before.version !== version)
      throw new AppError("Melodien er endra. Last sida på nytt.", 409);
    await db.query(
      "UPDATE melody_tracks SET tempo=$2,version=version+1 WHERE id=$1",
      [id, tempo],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state) VALUES($1,'Standardtempo endra',$2,$3)",
      [user.id, JSON.stringify(before), JSON.stringify({ ...before, tempo })],
    );
  });
}
export async function reviewMelodyFeedback(
  email: string,
  id: string,
  status: string,
  decision: string,
) {
  if (
    !["new", "resolved", "rejected"].includes(status) ||
    decision.length > 2000
  )
    throw new AppError("Ugyldig vurdering.");
  await transaction(async (db) => {
    const user = await publishingEditor(db, email);
    const before = (
      await db.query("SELECT * FROM melody_feedback WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (!before) throw new AppError("Tilbakemeldinga finst ikkje.", 404);
    await db.query(
      "UPDATE melody_feedback SET status=$2,decision=$3 WHERE id=$1",
      [id, status, decision.trim()],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state) VALUES($1,'Meloditilbakemelding vurdert',$2,$3)",
      [user.id, JSON.stringify(before), JSON.stringify({ status, decision })],
    );
  });
}

export async function pendingMelodyFeedback(page = 1) {
  const offset =
    (Math.max(1, Math.min(1000000, Math.floor(page) || 1)) - 1) * 50;
  const found = await rows<{
    id: string;
    track_id: string;
    revision: string;
    title: string;
    variant: string;
    rating: string | null;
    tempo: number | null;
    beat: number;
    comment: string;
    created_at: string;
    scansion: { verse: number; revision: string; beat: number } | null;
  }>(
    `SELECT f.id,f.track_id,f.revision,t.title,t.variant,f.rating,f.tempo,f.beat,
      f.comment,f.created_at,f.scansion
    FROM melody_feedback f JOIN melody_tracks t ON t.id=f.track_id
    WHERE f.status='new' ORDER BY f.created_at,f.id LIMIT 51 OFFSET $1`,
    [offset],
  );
  return { items: found.slice(0, 50), hasNext: found.length > 50 };
}

export async function melodyHistory() {
  // Existing events predate the split into editorial sites. Their event names and
  // saved track references identify them without rewriting the audit trail.
  return rows<{
    id: string;
    event: string;
    note: string;
    created_at: string;
    name: string | null;
    track_id: string | null;
    title: string | null;
    variant: string | null;
    before_state: {
      status?: string;
      tempo?: number;
      scansion?: { verse: number };
    } | null;
    after_state: {
      status?: string;
      decision?: string;
      tempo?: number;
      revision?: string;
    } | null;
  }>(`SELECT a.id,a.event,a.note,a.created_at,e.name,t.id AS track_id,t.title,t.variant,
       a.before_state,a.after_state
    FROM audit a LEFT JOIN editors e ON e.id=a.actor_id
    LEFT JOIN melody_tracks t ON t.id=COALESCE(a.after_state->>'track_id',
       a.before_state->>'track_id',a.before_state->>'id')
    WHERE a.event IN ('MusicXML lasta opp','Melodiversjon godkjend',
       'Standardtempo endra','Meloditilbakemelding vurdert','Standardinstrument endra')
    ORDER BY a.id DESC LIMIT 100`);
}
