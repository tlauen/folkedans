import { readMusicXml } from "./musicxml.ts";
import tracks from "../data/melodiar.json" with { type: "json" };
// The caller owns the transaction; the active-version foreign key is deferred.
export async function seedMelodies(db: {
  query: (sql: string, values?: any[]) => Promise<any>;
}) {
  for (const t of tracks) {
    const data = readMusicXml(t.xml, t.tempo, t.beat_unit).song;
    await db.query(
      "INSERT INTO melody_tracks(id,title,variant,group_id,beat_unit,tempo,active_revision) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING",
      [t.id, t.title, t.variant, t.group_id, t.beat_unit, t.tempo, t.revision],
    );
    await db.query(
      "INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,base_version,reason) VALUES($1,$2,$3,$4,$5,'approved',1,'Opphavleg kontrollert avskrift') ON CONFLICT(id) DO NOTHING",
      [t.revision, t.id, t.xml, t.content_hash, JSON.stringify(data)],
    );
  }
}
