import seed from "../data/lister.json" with { type: "json" };
import pilot from "../data/turdans-pilot.json" with { type: "json" };
import { readMusicXml } from "./musicxml.ts";
import { createHash } from "node:crypto";
export const sourceKey = (data: Record<string, string>) =>
  createHash("sha256")
    .update(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(data).sort(([a], [b]) => a.localeCompare(b, "en")),
        ),
      ),
    )
    .digest("hex");
export async function seedDances(db: {
  query: (sql: string, args?: any[]) => Promise<any>;
}) {
  await db.query(
    `INSERT INTO dance_sources(category,url) SELECT key,url FROM jsonb_to_recordset($1::jsonb) AS s(key text,url text) ON CONFLICT DO NOTHING`,
    [JSON.stringify(seed.sources)],
  );
  const inserted = await db.query(
    `INSERT INTO dance_rows(id,category,data) SELECT id,category,data FROM jsonb_to_recordset($1::jsonb) AS r(id uuid,category text,data jsonb) ON CONFLICT DO NOTHING RETURNING id`,
    [JSON.stringify(seed.rows)],
  );
  const imports = seed.rows.map((r) => ({
    category: r.category,
    source_key: sourceKey(r.data as unknown as Record<string, string>),
    row_id: r.id,
    baseline: r.data,
  }));
  await db.query(
    `INSERT INTO dance_imports(category,source_key,row_id,baseline) SELECT category,source_key,row_id,baseline FROM jsonb_to_recordset($1::jsonb) AS r(category text,source_key text,row_id uuid,baseline jsonb) ON CONFLICT DO NOTHING`,
    [JSON.stringify(imports)],
  );
  // Only the first import establishes links. A later migration must not undo a removal.
  await db.query(
    `INSERT INTO dance_melody_links SELECT row_id,group_id FROM jsonb_to_recordset($1::jsonb) AS l(row_id uuid,group_id text) WHERE row_id=ANY($2::uuid[]) ON CONFLICT DO NOTHING`,
    [
      JSON.stringify(seed.links),
      inserted.rows.map((r: { id: string }) => r.id),
    ],
  );
}

export async function seedTurdansPilot(db: {
  query: (sql: string, args?: any[]) => Promise<any>;
}) {
  for (const t of pilot) {
    const score = readMusicXml(t.xml, t.tempo, t.beat_unit);
    const inserted = await db.query(
      "INSERT INTO melody_tracks(id,title,variant,group_id,beat_unit,tempo,active_revision,instrument,source_label,source_url,generation) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING RETURNING id",
      [
        t.id,
        t.title,
        t.variant,
        t.group_id,
        t.beat_unit,
        t.tempo,
        t.revision,
        t.instrument,
        t.source_label,
        t.source_url,
        JSON.stringify(t.generation),
      ],
    );
    if (!inserted.rows.length) continue;
    await db.query(
      "INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,base_version,reason) VALUES($1,$2,$3,$4,$5,'approved',1,$6) ON CONFLICT DO NOTHING",
      [
        t.revision,
        t.id,
        score.xml,
        t.content_hash,
        JSON.stringify(score.song),
        t.reason,
      ],
    );
    const row = (
      await db.query(
        "SELECT id FROM dance_rows WHERE category='turdans' AND data->>'Namn'='Fandango frå Austlandet' AND data->>'Kjelde'='NF:T' AND data->>'Sidetal'='205'",
      )
    ).rows[0];
    if (!row) throw Error("Manglar kjelderada til Fandango.");
    await db.query(
      "INSERT INTO dance_melody_links VALUES($1,$2) ON CONFLICT DO NOTHING",
      [row.id, t.group_id],
    );
  }
}

/** Retire the two pilot parts without moving versions or feedback to a different score. */
export async function consolidateFandango(db: {
  query: (sql: string, args?: any[]) => Promise<any>;
}) {
  await seedTurdansPilot(db);
  await db.query(
    "UPDATE melody_tracks SET superseded_by='fandango-austlandet' WHERE id=ANY($1::text[]) AND superseded_by IS NULL",
    [["fandango-austlandet-bytomfot", "fandango-austlandet-vals"]],
  );
}
