import { readMusicXml } from "./musicxml.ts";
import tracks from "../data/melodiar.json" with { type: "json" };
// The caller owns the transaction; the active-version foreign key is deferred.
export async function seedMelodies(db: {
  query: (sql: string, values?: any[]) => Promise<any>;
}, reason = "Opphavleg kontrollert avskrift") {
  for (const t of tracks) {
    const data = readMusicXml(t.xml, t.tempo, t.beat_unit).song;
    await db.query(
      "INSERT INTO melody_tracks(id,title,variant,group_id,beat_unit,tempo,active_revision) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING",
      [t.id, t.title, t.variant, t.group_id, t.beat_unit, t.tempo, t.revision],
    );
    await db.query(
      "INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,base_version,reason) VALUES($1,$2,$3,$4,$5,'approved',1,$6) ON CONFLICT(id) DO NOTHING",
      [t.revision, t.id, t.xml, t.content_hash, JSON.stringify(data), reason],
    );
  }
}

// Explicit source upgrade only: normal migrations never replace editorial choices.
// Keep previous versions and their feedback, and invalidate open editorial forms.
export async function upgradeMelodyBases(
  db: { query: (sql: string, values?: any[]) => Promise<any> },
  previous: { id: string; revision: string; beat_unit: number }[],
) {
  await seedMelodies(db, "Songtekst frå boknotane; retta songslag for Dvergemøy");
  const updated: string[] = [], skipped: string[] = [];
  for (const t of tracks) {
    const old = previous.find((p) => p.id === t.id);
    if (!old) throw Error(`Manglar førversjon for ${t.id}`);
    if (old.revision === t.revision) continue;
    const result = await db.query(
      "UPDATE melody_tracks SET active_revision=$1,beat_unit=$2,version=version+1 WHERE id=$3 AND active_revision=$4 AND beat_unit=$5 RETURNING id",
      [t.revision, t.beat_unit, t.id, old.revision, old.beat_unit],
    );
    (result.rows.length ? updated : skipped).push(t.id);
  }
  return { updated, skipped };
}
