const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const draft = path.join(__dirname, "../notar/utkast/turdansar");
const read = (name) =>
  JSON.parse(fs.readFileSync(path.join(draft, name), "utf8"));

test("Turdansregisteret skil mellom 73 dansar med notar og fire lokale springarar", () => {
  const dances = read("kjeldekart.json").dances;
  assert.equal(dances.length, 77);
  assert.equal(new Set(dances.map((d) => d.row_id)).size, 77);
  assert.deepEqual(
    dances
      .filter((d) => d.status === "no-book-score-local-springar")
      .map((d) => d.dance_page),
    [97, 98, 108, 110],
  );
  const scores = read("slatter.json");
  assert.deepEqual(
    scores.map((s) => s.number),
    Array.from({ length: 127 }, (_, i) => i + 1),
  );
  const covered = new Set(scores.flatMap((s) => s.row_ids));
  assert.equal(covered.size, 73);
  for (const dance of dances)
    assert.equal(
      covered.has(dance.row_id),
      dance.status !== "no-book-score-local-springar",
    );
});

test("Avspelingane følgjer dokumenterte danseskilnader og temposkifte", async () => {
  const { readMusicXml } = await import("../redaksjon/lib/musicxml.ts");
  const groups = read("provelytting.json");
  const songs = new Map();
  for (const group of groups) {
    assert.equal(group.preview, true);
    assert(group.row_ids.length > 0);
    for (const track of group.tracks) {
      const song = readMusicXml(
        track.preview_xml,
        track.tempo,
        track.beat_unit,
      ).song;
      assert(song.events.every((e) => e.duration > 0));
      songs.set(track.id, song);
    }
  }
  // Siste vek skal spelast to gonger til Sekskrossedans, éin til Tre-/Nikrossedans.
  assert(Math.abs(songs.get("nft-009-sekskrossedans").duration - 58) < 1e-8);
  assert(
    Math.abs(songs.get("nft-009-tre-og-nikrossedans").duration - 37) < 1e-8,
  );
  assert(
    songs.get("nft-113-stoggen").duration >
      songs.get("nft-113-polkastoppen").duration,
  );
  const brekke = songs.get("nft-009-sekskrossedans");
  assert(
    brekke.tempo_changes.some((c) => c.start === 16 && c.quarter_tempo === 152),
  );
  const trondheim = songs.get("nft-062");
  assert(trondheim.tempo_changes.some((c) => c.quarter_tempo === 90));
  // Source accidentals in Krabbelur must survive the D-major key signature.
  const krabbelur = songs.get("nft-003");
  assert.deepEqual(
    krabbelur.events.slice(0, 5).map((e) => e.midi),
    [69, 69, 68, 69, 73],
  );
});
