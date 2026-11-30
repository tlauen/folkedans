import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { rows, transaction } from "../lib/db.ts";
import {
  audioSettings,
  publicAudio,
  saveAudioSettings,
  saveRecording,
} from "../lib/audio.ts";

test(
  "lyd: av-brytar, fagrettar, gamle versjonar og dokumentert oppskriftskopling",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const id = "synthetic-" + randomUUID(),
      admin = id + "@example.org",
      editor = id + "-editor@example.org",
      reader = id + "-reader@example.org";
    const original = await audioSettings();
    try {
      await transaction(async (db) => {
        await db.query(
          "INSERT INTO editors(email,name,role,domains,can_publish) VALUES($1,'Syntetisk admin','admin','{source}',true),($2,'Syntetisk fagredaktør','editor','{source}',true),($3,'Syntetisk lesar','editor','{source}',false)",
          [admin, editor, reader],
        );
        await db.query(
          "INSERT INTO audio_recordings(id,title,singer,place,tsb,source_tsb,file_url,source_url,source_page,sha256,bytes) VALUES($1,'Syntetisk opptak','Testperson','Teststad','A039','A039','https://example.org/test.mp3','https://example.org/original','https://example.org/','synthetic',1234)",
          [id],
        );
      });
      await assert.rejects(
        () => saveAudioSettings(editor, true, original.version),
        /administrator/,
      );
      await saveAudioSettings(admin, false, original.version);
      assert.deepEqual(await publicAudio(), {
        enabled: false,
        recordings: [],
        ballads: [],
      });
      await assert.rejects(
        () => saveAudioSettings(admin, true, original.version),
        /Last sida/,
      );
      const off = await audioSettings();
      await saveAudioSettings(admin, true, off.version);
      assert.ok((await publicAudio()).recordings.some((r) => r.id === id));
      const input = {
        id,
        version: 1,
        tsb: "A039",
        active: true,
        ballad_url: "/ballade/beiarblakken/",
        record_url: "",
        note: "",
      };
      await assert.rejects(
        () => saveRecording(reader, input),
        /publiseringsrett/,
      );
      await assert.rejects(
        () =>
          saveRecording(editor, {
            ...input,
            ballad_url: "/ballade/agnete_og_havmannen/",
          }),
        /passar ikkje/,
      );
      await assert.rejects(
        () =>
          saveRecording(editor, {
            ...input,
            record_url: "/ballade/beiarblakken/oppskrift25/",
          }),
        /Grunngje/,
      );
      await assert.rejects(
        () =>
          saveRecording(editor, {
            ...input,
            record_url: "/ballade/agnete_og_havmannen/oppskrift1/",
            note: "Syntetisk dokumentasjon.",
          }),
        /TSB/,
      );
      await saveRecording(editor, {
        ...input,
        record_url: "https://folkedans.net/ballade/beiarblakken/oppskrift25/",
        note: "Syntetisk dokumentert oppskriftskopling.",
      });
      const published = (await publicAudio()).recordings.find(
        (r) => r.id === id,
      )!;
      assert.equal(published.record_url, "/ballade/beiarblakken/oppskrift25/");
      assert.equal(published.reviewed, true);
      await assert.rejects(() => saveRecording(editor, input), /Last sida/);
      await saveRecording(editor, { ...input, version: 2, active: false });
      assert.ok(!(await publicAudio()).recordings.some((r) => r.id === id));
      const on = await audioSettings();
      await saveAudioSettings(admin, false, on.version);
      assert.equal((await publicAudio()).recordings.length, 0);
    } finally {
      await transaction(async (db) => {
        await db.query("DELETE FROM audio_recordings WHERE id=$1", [id]);
        await db.query(
          "DELETE FROM audit WHERE actor_id IN (SELECT id FROM editors WHERE email=ANY($1::text[]))",
          [[admin, editor, reader]],
        );
        await db.query("DELETE FROM editors WHERE email=ANY($1::text[])", [
          [admin, editor, reader],
        ]);
        await db.query(
          "UPDATE audio_settings SET enabled=$1,version=version+1 WHERE id=1",
          [original.enabled],
        );
      });
    }
  },
);
