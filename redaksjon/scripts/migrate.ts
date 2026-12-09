import { readFile } from "node:fs/promises";
import pg from "pg";
import { seedSourceLinks } from "../lib/source-link-seed.ts";
import { seedDances, consolidateFandango } from "../lib/dance-seed.ts";
import { seedSongdansar } from "../lib/songdans-seed.ts";
import { seedDansevisur } from "../lib/dansevisur-seed.ts";
import { seedTurdansar } from "../lib/turdans-seed.ts";
import { seedAdministrator } from "../lib/editor-seed.ts";
import { publicPath, type Kind } from "../lib/domain.ts";
if (!process.env.DATABASE_URL || !process.env.ADMIN_EMAIL)
  throw Error("DATABASE_URL og ADMIN_EMAIL må vere sette.");
const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
  throw Error("Ugyldig administratore-post.");
const db = new pg.Client({
  connectionString:
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
});
await db.connect();
try {
  await db.query("BEGIN");
  await db.query(
    await readFile(new URL("../data/schema.sql", import.meta.url), "utf8"),
  );
  const seed = JSON.parse(
    await readFile(new URL("../data/arkiv.json", import.meta.url), "utf8"),
  );
  await db.query(
    `INSERT INTO entities(id,kind,label,aliases,details,public_path) SELECT id,kind,label,aliases,details,public_path FROM jsonb_to_recordset($1::jsonb) AS x(id text,kind text,label text,aliases jsonb,details jsonb,public_path text) ON CONFLICT DO NOTHING`,
    [JSON.stringify(seed.entities)],
  );
  await db.query(
    `INSERT INTO records(id,title,url,metadata) SELECT x->>'id',x->>'title',x->>'url',x FROM jsonb_array_elements($1::jsonb) x ON CONFLICT DO NOTHING`,
    [JSON.stringify(seed.records)],
  );
  await db.query(
    `INSERT INTO record_links(record_id,role,entity_id,original_entity_id,raw) SELECT record_id,role,entity_id,entity_id,raw FROM jsonb_to_recordset($1::jsonb) AS x(record_id text,role text,entity_id text,raw text) ON CONFLICT DO NOTHING`,
    [JSON.stringify(seed.links)],
  );
  await seedSourceLinks(db);
  await seedAdministrator(db, email);
  for (const name of ["lydopptak.json", "nfm-lydopptak.json"]) {
    const audio = JSON.parse(
      await readFile(new URL("../data/" + name, import.meta.url), "utf8"),
    );
    await db.query(
      `INSERT INTO audio_recordings(id,title,singer,place,tsb,source_tsb,file_url,source_url,source_page,source_name,sha256,bytes,ballad_url,reviewed,note)
      SELECT id,title,singer,place,tsb,tsb,file_url,source_url,source_page,
        COALESCE(source_name,'Folkemusikkarkivet i Telemark'),sha256,bytes,
        COALESCE(ballad_url,''),COALESCE(reviewed,false),COALESCE(note,'')
      FROM jsonb_to_recordset($1::jsonb) AS r(id text,title text,singer text,place text,tsb text,file_url text,source_url text,source_page text,source_name text,sha256 text,bytes bigint,ballad_url text,reviewed boolean,note text)
      ON CONFLICT(id) DO NOTHING`,
      [JSON.stringify(audio.recordings)],
    );
  }
  const missing = await db.query<{ id: string; kind: Kind; label: string }>(
    "SELECT id,kind,label FROM entities WHERE edited AND public_path=''",
  );
  for (const e of missing.rows)
    await db.query("UPDATE entities SET public_path=$2 WHERE id=$1", [
      e.id,
      publicPath(e.kind, e.label, e.id),
    ]);
  await seedDances(db);
  await seedSongdansar(db);
  await consolidateFandango(db);
  await seedTurdansar(db);
  await seedDansevisur(db);
  await db.query("COMMIT");
  console.log(
    "Databaseskjema og offentlege arkivopplysningar er klare. Eksisterande endringar er tekne vare på.",
  );
} catch (e) {
  await db.query("ROLLBACK");
  throw e;
} finally {
  await db.end();
}
