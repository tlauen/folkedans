import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { cleanScansion } from "../lib/scansion-content.ts";
test("Alle skanderingar kan redigerast utan tap av kjelder, og ugyldige rytmefelt blir stoppa", () => {
  const root = new URL("../../melodi/", import.meta.url);
  let n = 0;
  for (const name of readdirSync(root)) {
    let original: string;
    try {
      original = readFileSync(
        new URL(name + "/heile-songen/vers.json", root),
        "utf8",
      );
    } catch {
      continue;
    }
    const before = JSON.parse(original),
      after = JSON.parse(cleanScansion(original, original));
    assert.deepEqual(after.tracks, before.tracks);
    assert.deepEqual(
      after.karaoke.verses[0].source_crops,
      before.karaoke.verses[0].source_crops,
    );
    assert.match(after.feedback.revision, /^scansion-[a-f0-9]{64}$/);
    n++;
    const bad = structuredClone(before);
    bad.karaoke.verses[0].lines[0].tokens.find(
      (t: any) => t.kind !== "bar",
    ).start = -1;
    assert.throws(() => cleanScansion(JSON.stringify(bad), original));
    const linked = structuredClone(before);
    linked.karaoke.verses[0].source_image = "https://evil.invalid/";
    assert.equal(
      JSON.parse(cleanScansion(JSON.stringify(linked), original)).karaoke
        .verses[0].source_image,
      before.karaoke.verses[0].source_image,
    );
  }
  assert.equal(n, 34);
});
