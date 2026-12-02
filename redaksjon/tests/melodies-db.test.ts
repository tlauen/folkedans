import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { seedMelodies } from "../lib/melody-seed.ts";
import tracks from "../data/melodiar.json" with { type: "json" };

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
      "INSERT INTO redaksjon.editors(id,email,name,role,can_publish) VALUES($1,'admin@test.invalid','Testadmin','admin',true),($2,'reader@test.invalid','Testlesar','editor',false)",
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
      /publiseringsrett/,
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
      /publiseringsrett/,
    );
    await melodies.approveMelody("admin@test.invalid", falk.id, revision, 1);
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
    await engine.query(
      "UPDATE redaksjon.editors SET active=false WHERE id=$1",
      [admin],
    );
    await assert.rejects(
      () => melodies.setMelodyTempo("admin@test.invalid", falk.id, 80, 4),
      /publiseringsrett/,
    );
  } finally {
    mock.restoreAll();
    await engine.close();
  }
});
