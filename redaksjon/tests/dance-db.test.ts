import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { seedDances, seedTurdansPilot, consolidateFandango } from "../lib/dance-seed.ts";
import { seedMelodies } from "../lib/melody-seed.ts";
import { readMusicXml } from "../lib/musicxml.ts";
test("Lister: import, konfliktar, rettar, ny melodi og repeterbar migrering", async () => {
  const engine = new PGlite();
  const transaction = async (work: any) =>
    engine.transaction(async (db) => {
      await db.exec("SET LOCAL search_path TO redaksjon,public");
      return work({
        query: async (sql: string, v: any[]) => {
          const r = await db.query(sql, v);
          return { ...r, rowCount: r.affectedRows };
        },
      });
    });
  mock.module("../lib/db.ts", {
    namedExports: {
      transaction,
      rows: async (sql: string, v: any[]) =>
        transaction(async (db: any) => (await db.query(sql, v)).rows),
      configured: () => true,
    },
  });
  const dances = await import("../lib/dances.ts"),
    melodies = await import("../lib/melodies.ts"),
    create = await import("../lib/melody-create.ts");
  const query = (sql: string, v: any[] = []) =>
    transaction(async (db: any) => db.query(sql, v));
  const forbidden = (e: any) => e.status === 403;
  try {
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    await engine.exec(schema);
    await engine.exec(schema);
    await transaction(seedMelodies);
    await transaction(seedDances);
    await transaction(seedTurdansPilot);
    // Preserve the historical parts and feedback while replacing the published tune.
    for (const id of ["fandango-austlandet-bytomfot", "fandango-austlandet-vals"]) {
      await query("INSERT INTO melody_tracks(id,title,group_id,tempo,beat_unit,active_revision) SELECT $1,title,group_id,tempo,beat_unit,NULL FROM melody_tracks WHERE id='fandango-austlandet'", [id]);
      await query("INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,base_version) SELECT $1,$2,xml,content_hash,data,status,base_version FROM melody_versions WHERE track_id='fandango-austlandet'", ["historical-"+id,id]);
      await query("UPDATE melody_tracks SET active_revision=$2 WHERE id=$1", [id,"historical-"+id]);
    }
    await query("INSERT INTO melody_feedback(track_id,revision,content_hash,rating,beat,comment,submission_id) SELECT track_id,id,content_hash,'wrong',3,'Bevar denne historiske meldinga',$1 FROM melody_versions WHERE track_id='fandango-austlandet-vals'", [randomUUID()]);
    const historical = (await query("SELECT * FROM melody_feedback ORDER BY id")).rows;
    await transaction(consolidateFandango);
    await transaction(consolidateFandango);
    assert.deepEqual((await query("SELECT * FROM melody_feedback ORDER BY id")).rows,historical);
    assert.equal((await melodies.melodyTracks()).filter(t => t.group_id==='fandango-fra-austlandet').length,1);
    assert.equal((await melodies.melodyTracks(true)).filter(t => t.group_id==='fandango-fra-austlandet').length,3);
    assert.equal((await dances.publicDances()).tracks.filter(t => t.group_id==='fandango-fra-austlandet').length,1);
    const all = await dances.danceRows();
    assert.equal(all.length, 850);
    assert.equal((await dances.danceRows("turdans")).length, 183);
    await query(
      `INSERT INTO editors(email,name,role,sites,can_publish_folkedans) VALUES('publish@test.invalid','Godkjennar','editor',ARRAY['folkedans'],true),('reader@test.invalid','Redaktør','editor',ARRAY['folkedans'],false),('archive@test.invalid','Arkiv','admin',ARRAY['balladearkivet'],true)`,
    );
    const row = all.find(
      (r) =>
        r.category === "turdans" && r.data.Namn === "Fandango frå Austlandet",
    )!;
    const retryKey = randomUUID();
    const retryInput = {
      row_id: row.id,
      category: "turdans",
      data: { ...row.data, Vers: "1" },
      reason: "Syntetisk idempotensprøve",
      base_version: 1,
      request_key: retryKey,
    };
    const once = await dances.proposeDance("reader@test.invalid", retryInput);
    assert.equal(
      await dances.proposeDance("reader@test.invalid", retryInput),
      once,
    );
    await dances.decideDance(
      "publish@test.invalid",
      once,
      "rejected",
      "Berre ei innlesingsprøve",
    );
    const beforeLinks = (
      await query("SELECT * FROM dance_melody_links WHERE row_id=$1", [row.id])
    ).rows;
    assert.equal(beforeLinks.length, 1);
    const id = await dances.proposeDance("reader@test.invalid", {
      row_id: row.id,
      category: "turdans",
      data: { ...row.data, Sidetal: "206" },
      reason: "Syntetisk retting",
      base_version: 1,
    });
    await assert.rejects(
      () => dances.decideDance("reader@test.invalid", id, "approved", ""),
      forbidden,
    );
    await assert.rejects(
      () =>
        dances.proposeDance("archive@test.invalid", {
          category: "turdans",
          data: { Namn: "Ny" },
          reason: "Syntetisk",
        }),
      forbidden,
    );
    await dances.decideDance(
      "publish@test.invalid",
      id,
      "approved",
      "Kontrollert",
    );
    assert.equal((await dances.danceRow(row.id))!.data.Sidetal, "206");
    assert.deepEqual(
      (
        await query("SELECT * FROM dance_melody_links WHERE row_id=$1", [
          row.id,
        ])
      ).rows,
      beforeLinks,
    );
    await transaction(seedDances);
    assert.equal(
      (await dances.danceRow(row.id))!.data.Sidetal,
      "206",
      "Seed never restores edited values",
    );
    const rid = randomUUID();
    const fixture = { ID: rid, Namn: "Prøverad", Kjelde: "TEST", Sidetal: "1" };
    await query(
      "INSERT INTO dance_rows(id,category,data) VALUES($1,'songleik',$2)",
      [rid, JSON.stringify(fixture)],
    );
    await query("DELETE FROM dance_imports WHERE category='songleik'");
    const { sourceKey } = await import("../lib/dance-seed.ts");
    await query(
      "INSERT INTO dance_imports(category,source_key,row_id,baseline) VALUES('songleik',$1,$2,$3)",
      [sourceKey(fixture), rid, JSON.stringify(fixture)],
    );
    const csv = (data: any) =>
      Object.keys(data).join(",") +
      "\n" +
      Object.values(data)
        .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
        .join(",") +
      "\n";
    let feed = { ...fixture, Film: "https://example.test/video" };
    const fetcher: any = async () => new Response(csv(feed));
    assert.equal((await dances.syncDanceSource("songleik", fetcher)).added, 1);
    assert.equal((await dances.syncDanceSource("songleik", fetcher)).added, 0);
    let p = (await dances.danceProposals()).find((p) => p.row_id === rid)!;
    const edit = await dances.proposeDance("reader@test.invalid", {
      row_id: rid,
      category: "songleik",
      data: { ...fixture, Sidetal: "2" },
      reason: "Redaktørretting",
      base_version: 1,
    });
    await dances.decideDance("publish@test.invalid", edit, "approved", "");
    await dances.decideDance("publish@test.invalid", p.id, "approved", "");
    let current = (await dances.danceRow(rid))!;
    assert.equal(current.data.Sidetal, "2");
    assert.equal(current.data.Film, "https://example.test/video");
    feed = { ...feed, Sidetal: "3" };
    await dances.syncDanceSource("songleik", fetcher);
    p = (await dances.danceProposals()).find((p) => p.row_id === rid)!;
    await assert.rejects(
      () => dances.decideDance("publish@test.invalid", p.id, "approved", ""),
      /Konflikt/,
    );
    await dances.decideDance(
      "publish@test.invalid",
      p.id,
      "rejected",
      "Beheld redaktørrettinga",
    );
    assert.equal((await dances.syncDanceSource("songleik", fetcher)).added, 0);
    await assert.rejects(
      () =>
        dances.syncDanceSource(
          "songleik",
          async () => new Response("<html>error</html>") as any,
        ),
      /feila/,
    );
    assert.equal((await dances.danceRow(rid))!.data.Sidetal, "2");
    await dances.setGoogleEnabled("publish@test.invalid", "songleik", false);
    assert.equal(
      (
        await dances.syncDanceSource("songleik", (async () => {
          throw Error("must not fetch");
        }) as any)
      ).added,
      0,
    );
    await dances.setGoogleEnabled("publish@test.invalid", "songleik", true);
    feed = {
      Namn: "Nytt prøvenamn",
      Kjelde: "TEST",
      Sidetal: "3",
      Film: "https://example.test/video",
    } as any;
    await dances.syncDanceSource("songleik", fetcher);
    const rename = (await dances.danceProposals()).find(
      (p) => p.action === "create" && p.data.Namn === "Nytt prøvenamn",
    )!;
    assert.ok(rename);
    assert.equal(rename.row_id, null);
    await assert.rejects(
      () =>
        dances.decideDance(
          "publish@test.invalid",
          rename.id,
          "approved",
          "Kontrollert samanslåing",
          rid + "~0",
        ),
      /endra/,
    );
    const target = (await dances.danceRow(rid))!;
    await dances.decideDance(
      "publish@test.invalid",
      rename.id,
      "approved",
      "Kontrollert samanslåing",
      rid + "~" + target.version,
    );
    assert.equal((await dances.danceRow(rid))!.data.Namn, "Nytt prøvenamn");
    const removal = (await dances.danceProposals()).find(
      (p) => p.row_id === rid && p.action === "delete",
    )!;
    assert.ok(removal);
    await assert.rejects(
      () =>
        dances.decideDance("publish@test.invalid", removal.id, "approved", ""),
      /endra/,
    );
    await dances.decideDance(
      "publish@test.invalid",
      removal.id,
      "rejected",
      "Same oppføring etter namneretting",
    );
    assert.equal((await dances.syncDanceSource("songleik", fetcher)).added, 0);
    const pilot = (
      await query(
        "SELECT t.*,v.xml FROM melody_tracks t JOIN melody_versions v ON v.id=t.active_revision WHERE t.id='fandango-austlandet'",
      )
    ).rows[0];
    assert.equal(pilot.instrument, "violin");
    const parsed = readMusicXml(pilot.xml, pilot.tempo, pilot.beat_unit);
    assert.equal(parsed.song.duration, 112.5);
    assert.ok(parsed.song.events.every((n) => n.duration > 0));
    assert.deepEqual(readMusicXml(parsed.xml).song.events, parsed.song.events);
    const created = await create.createMelody(
      "reader@test.invalid",
      {
        row_id: row.id,
        title: "Ny prøveslått",
        variant: "",
        source_label: "Syntetisk kjelde",
        source_url: "",
        contributor: "Fiktiv bidragsytar",
        tempo: 100,
        beat_unit: 1,
        instrument: "violin",
        reason: "Syntetisk prøve",
        group_id: "",
      },
      pilot.xml,
    );
    assert.equal(
      (await dances.publicDances()).tracks.some(
        (t: any) => t.id === created.id,
      ),
      false,
      "Draft is private",
    );
    await assert.rejects(
      () =>
        melodies.approveMelody(
          "reader@test.invalid",
          created.id,
          created.revision,
          1,
        ),
      forbidden,
    );
    await melodies.approveMelody(
      "publish@test.invalid",
      created.id,
      created.revision,
      1,
    );
    const snapshot = await dances.publicDances();
    assert.ok(
      snapshot.tracks.some(
        (t: any) =>
          t.id === created.id && t.contributor === "Fiktiv bidragsytar",
      ),
    );
    assert.ok(
      snapshot.links.some(
        (l: any) => l.row_id === row.id && l.group_id === created.id,
      ),
    );
    await dances.linkDanceMelody(
      "publish@test.invalid",
      row.id,
      "fandango-fra-austlandet",
      true,
    );
    await transaction(seedDances);
    await transaction(seedTurdansPilot);
    assert.equal(
      (
        await query(
          "SELECT * FROM dance_melody_links WHERE row_id=$1 AND group_id='fandango-fra-austlandet'",
          [row.id],
        )
      ).rows.length,
      0,
      "Seeding never restores a deliberately removed link",
    );
  } finally {
    mock.restoreAll();
    await engine.close();
  }
});
