// Additiv migrering av kjeldekoplingar. Bruk ei direkte DATABASE_URL til rett miljø.
import pg from "pg";
import { readFile } from "node:fs/promises";
import { seedSourceLinks } from "../lib/source-link-seed.ts";
if (!process.env.DATABASE_URL) throw Error("DATABASE_URL må vere sett.");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query("BEGIN");
  await db.query("SET LOCAL search_path TO redaksjon,public");
  const before = (
    await db.query(
      `SELECT (SELECT count(*) FROM records) AS records,(SELECT count(*) FROM editors) AS editors,(SELECT count(*) FROM changes) AS changes,(SELECT count(*) FROM audio_recordings) AS audio,(SELECT count(*) FROM melody_tracks) AS melodies`,
    )
  ).rows[0];
  await db.query(
    await readFile(
      new URL(
        "../data/migrations/20261207-kjeldekoplingar.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.query(
    await readFile(
      new URL("../data/migrations/20261207-source-votes.sql", import.meta.url),
      "utf8",
    ),
  );
  await seedSourceLinks(db);
  const after = (
    await db.query(
      `SELECT (SELECT count(*) FROM records) AS records,(SELECT count(*) FROM editors) AS editors,(SELECT count(*) FROM changes) AS changes,(SELECT count(*) FROM audio_recordings) AS audio,(SELECT count(*) FROM melody_tracks) AS melodies`,
    )
  ).rows[0];
  if (JSON.stringify(before) !== JSON.stringify(after))
    throw Error("Uventa endring av eksisterande tabellar.");
  const result = await db.query(
    "SELECT status,count(*) AS links,count(DISTINCT record_id) AS records FROM source_links GROUP BY status ORDER BY status",
  );
  await db.query("COMMIT");
  console.log(JSON.stringify({ existing: after, source_links: result.rows }));
} catch (e) {
  await db.query("ROLLBACK");
  throw e;
} finally {
  await db.end();
}
