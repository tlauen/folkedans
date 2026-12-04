import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { seedMelodies } from "../lib/melody-seed.ts";
import tracks from "../data/melodiar.json" with { type: "json" };
import scansions from "../data/skandering.json" with { type: "json" };

test("Migrering, tilbakemelding, opplasting, godkjenning og tilbakeføring i isolert PostgreSQL", async () => {
  const engine = new PGlite();
  const query = (db: any) => async (sql: string, values?: unknown[]) => {
    const r = await db.query(sql, values);
    return { ...r, rowCount: r.affectedRows };
  };
  const transaction = async (work: any) =>
    engine.transaction(async (db) => {
      await db.exec("SET LOCAL search_path TO redaksjon,public");
      return work({ query: query(db) });
    });
  mock.module("../lib/db.ts", {
    namedExports: {
      transaction,
      rows: async (sql: string, values: unknown[]) =>
        transaction(async (db: any) => (await db.query(sql, values)).rows),
      configured: () => true,
    },
  });
  const melodies = await import("../lib/melodies.ts");
  const active = async (id: string) => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = "synthetic-local";
    try {
      return await melodies.activeMelody(id);
    } finally {
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  };
  try {
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    await engine.exec(schema);
    await engine.exec(schema); // The checked-in migration must be repeatable.
    await transaction(seedMelodies);
    const admin = randomUUID(),
      editor = randomUUID();
    await engine.query(
      "INSERT INTO redaksjon.editors(id,email,name,role,can_publish,sites) VALUES($1,'admin@test.invalid','Testadmin','admin',true,ARRAY['folkedans','balladearkivet']),($2,'reader@test.invalid','Testlesar','editor',false,ARRAY['folkedans'])",
      [admin, editor],
    );
    const falk = tracks[0],
      input = {
        track_id: falk.id,
        revision: falk.revision,
        content_hash: falk.content_hash,
        rating: "wrong",
        tempo: 85,
        beat: 0.5,
        comment: "Test: første tone bør vere G.",
        submission_id: randomUUID(),
      };
    assert.deepEqual(
      await melodies.publicMelodyFeedback(falk.id, falk.revision),
      {
        id: falk.id,
        revision: falk.revision,
        up: 0,
        down: 0,
        tempos: [],
        tempo_count: 0,
      },
    );
    const scan = scansions.find((s) => s.song_id === "falkvord-lommannsson")!;
    const scansionInput = {
      ...input,
      ...scan.tracks[0],
      beat: 0,
      submission_id: randomUUID(),
      scansion: {
        song_id: scan.song_id,
        revision: scan.revision,
        verse: 3,
        beat: scan.verses[2].start + 1,
      },
    };
    const scanId = await melodies.createMelodyFeedback(
      scansionInput,
      "synthetic-scan",
    );
    assert.equal(
      await melodies.createMelodyFeedback(scansionInput, "synthetic-scan"),
      scanId,
    );
    const scanFeedback = await melodies.scansionFeedback(
      "falkvord-lommannsson",
    );
    assert.equal(scanFeedback.length, 1);
    assert.deepEqual(scanFeedback[0].scansion, scansionInput.scansion);
    assert.equal((await melodies.melodyFeedback(falk.id)).length, 0);
    assert.equal(
      (await melodies.publicMelodyFeedback(falk.id, falk.revision)).down,
      0,
      "Scansion reports never change melody votes",
    );
    for (const context of [
      { ...scansionInput.scansion, verse: 999 },
      { ...scansionInput.scansion, beat: 1 },
      { ...scansionInput.scansion, revision: "scansion-" + "f".repeat(64) },
      { ...scansionInput.scansion, song_id: "horpa" },
    ]) {
      await assert.rejects(
        () =>
          melodies.createMelodyFeedback(
            {
              ...scansionInput,
              submission_id: randomUUID(),
              scansion: context,
            },
            "synthetic-scan",
          ),
        /kjend skandering/,
      );
    }
    await assert.rejects(
      () =>
        melodies.reviewMelodyFeedback(
          "reader@test.invalid",
          scanId,
          "resolved",
          "",
        ),
      /godkjenningsrett/,
    );
    await melodies.reviewMelodyFeedback(
      "admin@test.invalid",
      scanId,
      "resolved",
      "Rytmen er retta.",
    );
    assert.equal(
      (await melodies.scansionFeedback("falkvord-lommannsson"))[0].status,
      "resolved",
    );
    const id = await melodies.createMelodyFeedback(input, "synthetic-local");
    assert.equal(
      await melodies.createMelodyFeedback(input, "synthetic-local"),
      id,
    );
    assert.equal((await melodies.melodyFeedback(falk.id)).length, 1);
    assert.deepEqual(
      await melodies.publicMelodyFeedback(falk.id, falk.revision),
      {
        id: falk.id,
        revision: falk.revision,
        up: 0,
        down: 1,
        tempos: [85],
        tempo_count: 1,
      },
    );
    for (const [rating, tempo] of [
      ["right", 90],
      ["right", 90],
      ["right", null],
      ["wrong", 85],
    ] as const) {
      await melodies.createMelodyFeedback(
        { ...input, rating, tempo, submission_id: randomUUID() },
        "synthetic-local",
      );
    }
    assert.deepEqual(
      await melodies.publicMelodyFeedback(falk.id, falk.revision),
      {
        id: falk.id,
        revision: falk.revision,
        up: 3,
        down: 2,
        tempos: [85, 90],
        tempo_count: 2,
      },
    );
    await melodies.reviewMelodyFeedback(
      "admin@test.invalid",
      id,
      "rejected",
      "Syntetisk avvising.",
    );
    assert.deepEqual(
      await melodies.publicMelodyFeedback(falk.id, falk.revision),
      {
        id: falk.id,
        revision: falk.revision,
        up: 3,
        down: 1,
        tempos: [90],
        tempo_count: 2,
      },
    );
    await assert.rejects(
      () =>
        melodies.createMelodyFeedback(
          {
            ...input,
            submission_id: randomUUID(),
            content_hash: "0".repeat(64),
          },
          "local",
        ),
      /kjend melodiversjon/,
    );
    await assert.rejects(
      () =>
        melodies.createMelodyFeedback(
          { ...input, submission_id: randomUUID(), beat: 1000 },
          "local",
        ),
      /kjend melodiversjon/,
    );
    await assert.rejects(
      () =>
        melodies.uploadMelody(
          "reader@test.invalid",
          falk.id,
          falk.xml,
          "Testretting",
          1,
        ),
      /godkjenningsrett/,
    );
    const corrected = falk.xml.replace("<step>A</step>", "<step>G</step>");
    const revision = await melodies.uploadMelody(
      "admin@test.invalid",
      falk.id,
      corrected,
      "Første tone retta i syntetisk test",
      1,
    );
    assert.equal(
      (await melodies.melodyTracks()).find((t) => t.id === falk.id)!
        .active_revision,
      falk.revision,
      "upload never changes active score",
    );
    await assert.rejects(
      () => melodies.publicMelodyVersion(falk.id, revision),
      /finst ikkje/,
    );
    await assert.rejects(
      () => melodies.publicMelodyFeedback(falk.id, revision),
      /finst ikkje/,
    );
    await assert.rejects(
      () => melodies.approveMelody("reader@test.invalid", falk.id, revision, 1),
      /godkjenningsrett/,
    );
    assert.equal(
      (await active(falk.id)).score_update,
      null,
      "Draft uploads must not receive public credit",
    );
    await melodies.approveMelody("admin@test.invalid", falk.id, revision, 1);
    const update = (await active(falk.id)).score_update!;
    assert.equal(update.person, "Testadmin");
    assert.ok(Number.isFinite(new Date(update.date).getTime()));
    assert.equal(
      (await melodies.melodyTracks()).find((t) => t.id === falk.id)!
        .active_revision,
      revision,
    );
    assert.deepEqual(await melodies.publicMelodyFeedback(falk.id, revision), {
      id: falk.id,
      revision,
      up: 0,
      down: 0,
      tempos: [],
      tempo_count: 0,
    });
    const approved = await melodies.publicMelodyVersion(falk.id, revision);
    assert.match(approved.xml, /<step>G<\/step>/);
    await assert.rejects(
      () =>
        melodies.approveMelody("admin@test.invalid", falk.id, falk.revision, 1),
      /endra/,
    );
    await transaction(seedMelodies);
    assert.equal(
      (await melodies.melodyTracks()).find((t) => t.id === falk.id)!
        .active_revision,
      revision,
      "migration preserves editorial choice",
    );
    await melodies.setMelodyTempo("admin@test.invalid", falk.id, 90, 2);
    await assert.rejects(
      () => melodies.setMelodyTempo("admin@test.invalid", falk.id, 100, 2),
      /endra/,
    );
    await melodies.reviewMelodyFeedback(
      "admin@test.invalid",
      id,
      "resolved",
      "Følgd opp i testversjonen.",
    );
    assert.equal(
      (await melodies.melodyFeedback(falk.id))[0].revision,
      falk.revision,
      "feedback stays attached to original revision",
    );
    await melodies.approveMelody(
      "admin@test.invalid",
      falk.id,
      falk.revision,
      3,
    );
    assert.equal(
      (await melodies.melodyTracks()).find((t) => t.id === falk.id)!
        .active_revision,
      falk.revision,
    );
    // The common queue includes old score revisions and scansion, excludes
    // handled responses, and paginates without dropping equal timestamps.
    await engine.exec("UPDATE redaksjon.melody_feedback SET status='resolved'");
    for (let i = 0; i < 52; i++)
      await engine.query(
        `INSERT INTO redaksjon.melody_feedback(track_id,revision,content_hash,rating,beat,comment,submission_id,scansion)
       VALUES($1,$2,$3,'wrong',1,$4,$5,$6)`,
        [
          falk.id,
          falk.revision,
          falk.content_hash,
          `Køtest ${i}`,
          randomUUID(),
          i === 0
            ? JSON.stringify({
                verse: 2,
                revision: "eldre-skandering",
                beat: 12,
              })
            : null,
        ],
      );
    const first = await melodies.pendingMelodyFeedback(1),
      second = await melodies.pendingMelodyFeedback(2);
    assert.equal(first.items.length, 50);
    assert.equal(first.hasNext, true);
    assert.equal(second.items.length, 2);
    assert.equal(second.hasNext, false);
    assert.equal(
      new Set([...first.items, ...second.items].map((f) => f.id)).size,
      52,
    );
    assert.ok(first.items.some((f) => f.scansion?.verse === 2));
    await melodies.reviewMelodyFeedback(
      "admin@test.invalid",
      first.items[0].id,
      "resolved",
      "Køen er handsama",
    );
    assert.equal(
      (await melodies.pendingMelodyFeedback()).items.some(
        (f) => f.id === first.items[0].id,
      ),
      false,
    );
    await engine.query(
      "INSERT INTO redaksjon.audit(actor_id,event,note) VALUES($1,'Lydtillegg slått på','Arkivtest'),($1,'Eige namn endra','Privat profil')",
      [admin],
    );
    const history = await melodies.melodyHistory();
    assert.ok(
      history.some(
        (e) => e.event === "MusicXML lasta opp" && e.track_id === falk.id,
      ),
    );
    assert.ok(
      history.some(
        (e) => e.event === "Standardtempo endra" && e.after_state?.tempo === 90,
      ),
    );
    assert.ok(
      history.some(
        (e) =>
          e.event === "Meloditilbakemelding vurdert" &&
          e.after_state?.decision === "Køen er handsama",
      ),
    );
    assert.ok(
      history.every(
        (e) => !["Lydtillegg slått på", "Eige namn endra"].includes(e.event),
      ),
    );
    const { historyLog } = await import("../lib/store.ts");
    const archiveHistory = await historyLog(["source"], true);
    assert.ok(archiveHistory.some((e) => e.event === "Lydtillegg slått på"));
    assert.ok(archiveHistory.every((e) => !history.some((m) => m.id === e.id)));
    assert.ok(archiveHistory.every((e) => e.event !== "Eige namn endra"));
    await engine.query(
      "UPDATE redaksjon.editors SET active=false WHERE id=$1",
      [admin],
    );
    await assert.rejects(
      () => melodies.setMelodyTempo("admin@test.invalid", falk.id, 80, 4),
      /godkjenningsrett/,
    );
  } finally {
    mock.restoreAll();
    await engine.close();
  }
});

test("Eksplisitt grunnoppdatering bevarer redaksjonsval, tempo og gamle tilbakemeldingar", async () => {
  const engine = new PGlite();
  const transaction = (work: any) =>
    engine.transaction(async (db) => {
      await db.exec("SET LOCAL search_path TO redaksjon,public");
      return work({
        query: (sql: string, values?: any[]) => db.query(sql, values),
      });
    });
  try {
    await engine.exec(
      await readFile(new URL("../data/schema.sql", import.meta.url), "utf8"),
    );
    await transaction(seedMelodies);
    const { upgradeMelodyBases } = await import("../lib/melody-seed.ts");
    const dverg = tracks.find((t) => t.id === "dvergemoy")!;
    const oldRevision = "base-" + "1".repeat(64),
      oldHash = "1".repeat(64);
    const other = tracks.find((t) => t.id === "horpa-tone-1")!;
    const previous = tracks.map((t) => ({
      ...t,
      ...(t.id === dverg.id
        ? { revision: oldRevision, beat_unit: 1 }
        : t.id === other.id
          ? { revision: "base-" + "2".repeat(64) }
          : {}),
    }));
    await transaction(async (db: any) => {
      await db.query(
        "INSERT INTO melody_versions(id,track_id,xml,content_hash,data,status,base_version,reason) SELECT $1,track_id,xml,$2,data,'approved',1,'Syntetisk førversjon' FROM melody_versions WHERE id=$3",
        [oldRevision, oldHash, dverg.revision],
      );
      await db.query(
        "UPDATE melody_tracks SET active_revision=$1,beat_unit=1,tempo=115 WHERE id=$2",
        [oldRevision, dverg.id],
      );
      await db.query(
        "INSERT INTO melody_feedback(track_id,revision,content_hash,rating,beat,submission_id) VALUES($1,$2,$3,'right',0,$4)",
        [dverg.id, oldRevision, oldHash, randomUUID()],
      );
    });
    const result = await transaction((db: any) =>
      upgradeMelodyBases(db, previous),
    );
    assert.deepEqual(result, { updated: [dverg.id], skipped: [other.id] });
    const state = await engine.query(
      "SELECT active_revision,beat_unit,tempo,version FROM redaksjon.melody_tracks WHERE id=$1",
      [dverg.id],
    );
    assert.deepEqual(state.rows[0], {
      active_revision: dverg.revision,
      beat_unit: 3,
      tempo: 115,
      version: 2,
    });
    assert.equal(
      (
        await engine.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM redaksjon.melody_feedback WHERE revision=$1",
          [oldRevision],
        )
      ).rows[0].n,
      1,
    );
    assert.equal(
      (
        await engine.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM redaksjon.melody_versions WHERE id=$1",
          [oldRevision],
        )
      ).rows[0].n,
      1,
    );
    const repeat = await transaction((db: any) =>
      upgradeMelodyBases(db, previous),
    );
    assert.deepEqual(
      repeat.updated,
      [],
      "running twice never replaces a newer choice",
    );
  } finally {
    await engine.close();
  }
});
