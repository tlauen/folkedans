import { test } from "node:test";
import assert from "node:assert/strict";
import { readMusicXml } from "../lib/musicxml.ts";
import { melodyFeedbackInput } from "../lib/melody-input.ts";
import tracks from "../data/melodiar.json" with { type: "json" };
import { readFileSync } from "node:fs";
const falk = tracks.find((t) => t.id === "falkvord-lommannsson")!;

test("Alle MusicXML-filer gir same tonar og lengder som dei kontrollerte avskriftene", () => {
  for (const t of tracks) {
    const parsed = readMusicXml(t.xml, t.tempo, t.beat_unit);
    assert.ok((parsed.xml.match(/<lyric /g) || []).length > 15, t.id + ': lyric survives canonicalization');
    const expected = JSON.parse(
      readFileSync(
        new URL("../../melodi/data/" + t.id + ".json", import.meta.url),
        "utf8",
      ),
    );
    assert.equal(parsed.song.events.length, expected.events.length, t.id);
    parsed.song.events.forEach((n, index) => {
      const e = expected.events[index];
      assert.equal(n.midi, e.midi, t.id);
      assert.ok(Math.abs(n.start - e.start) < 1e-6, t.id);
      assert.ok(Math.abs(n.duration - e.duration) < 1e-6, t.id);
    });
    assert.ok(Math.abs(parsed.song.duration - expected.duration) < 1e-6, t.id);
    assert.deepEqual(
      readMusicXml(parsed.xml, t.tempo, t.beat_unit).song,
      parsed.song,
    );
  }
});
test("Faste forteikn blir bevarte utan å transponere tonar eller miste oppløysingar", () => {
  const xml='<score-partwise><part><measure><attributes><divisions>1</divisions><key><fifths>-1</fifths></key><time><beats>3</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>B</step><alter>-1</alter><octave>4</octave></pitch><duration>1</duration></note><note><pitch><step>B</step><alter>0</alter><octave>4</octave></pitch><duration>1</duration></note><note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>';
  const parsed=readMusicXml(xml);
  assert.match(parsed.xml,/<key><fifths>-1<\/fifths><\/key>/);
  assert.deepEqual(parsed.song.events.map(n=>n.midi),[70,71,66]);
});
test("Opptakt og tekststavingar blir tekne vare på i fila til notemarkøren", () => {
  const parsed = readMusicXml(falk.xml, falk.tempo, falk.beat_unit);
  assert.equal(parsed.song.duration, 33);
  assert.equal(parsed.song.events[1].start, 0.5);
  assert.match(parsed.xml, /<syllabic>begin<\/syllabic><text>Tor<\/text>/);
  assert.match(parsed.xml, /<syllabic>end<\/syllabic><text>stein<\/text>/);
});
test("Innebygd markup, lenkjer og framande entitetar blir aldri sende til noteteiknaren", () => {
  const malicious = falk.xml
    .replace(
      "<work-title>Falkvord Lommannsson</work-title>",
      "<work-title>&lt;img src=x onerror=alert(1)&gt;</work-title>",
    )
    .replace(
      "<note>",
      '<note onclick="alert(1)"><image source="https://example.org/tracker"/>',
    );
  const clean = readMusicXml(malicious).xml;
  assert.ok(!clean.includes("onclick"));
  assert.ok(!clean.includes("source="));
  assert.ok(!clean.includes("<img"));
  assert.throws(
    () =>
      readMusicXml(
        '<!DOCTYPE score-partwise [<!ENTITY x SYSTEM "file:///etc/passwd">]>' +
          falk.xml,
      ),
    /entitet/,
  );
  assert.throws(() => readMusicXml("<bad>"), /gyldig/);
});
test("Akkordar, to stemmer, feil bindebogar og motstridande rytme blir avviste", () => {
  assert.throws(
    () => readMusicXml(falk.xml.replace("<note>", "<note><chord/>")),
    /melodistemme/,
  );
  assert.throws(
    () => readMusicXml(falk.xml.replace("<note>", "<note><voice>2</voice>")),
    /melodistemme/,
  );
  assert.throws(
    () => readMusicXml(falk.xml.replace("<note>", '<note><tie type="stop"/>')),
    /Bindebogen/,
  );
  assert.throws(
    () =>
      readMusicXml(
        falk.xml.replace("<type>eighth</type>", "<type>half</type>"),
      ),
    /stemmer/,
  );
  assert.throws(
    () =>
      readMusicXml(
        falk.xml.replace("<duration>96</duration>", "<duration>-1</duration>"),
      ),
    /notelengd/,
  );
});
test("Enkel repetisjon blir spelt to gonger og vist med repetisjonsteikn", () => {
  const xml =
    '<score-partwise><part><measure><attributes><divisions>1</divisions></attributes><barline><repeat direction="forward"/></barline><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note></measure><measure><note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration></note><barline><repeat direction="backward"/></barline></measure></part></score-partwise>';
  const parsed = readMusicXml(xml);
  assert.deepEqual(
    parsed.song.events.map((n) => n.midi),
    [60, 62, 60, 62],
  );
  assert.equal((parsed.xml.match(/<measure /g) || []).length, 2);
  assert.equal((parsed.xml.match(/<repeat /g) || []).length, 2);
  assert.deepEqual(readMusicXml(parsed.xml).song, parsed.song);
});
test("Feilmelding krev kommentar, versjonsidentitet og gyldig tempo", () => {
  const input = {
    track_id: falk.id,
    revision: falk.revision,
    content_hash: falk.content_hash,
    rating: "right",
    tempo: null,
    beat: 0.5,
    comment: "",
    submission_id: "a6b8b412-9a4c-43d9-aa14-0d32efc48451",
  };
  assert.ok(melodyFeedbackInput.safeParse(input).success);
  assert.ok(
    !melodyFeedbackInput.safeParse({ ...input, rating: "wrong" }).success,
  );
  assert.ok(!melodyFeedbackInput.safeParse({ ...input, tempo: 900 }).success);
  assert.ok(
    !melodyFeedbackInput.safeParse({ ...input, content_hash: "unknown" })
      .success,
  );
});

test("MusicXML-linjeskift blir bevarte utan å endre avspelinga eller hente layoutressursar", () => {
  const input = falk.xml
    .replace(
      '<measure number="4" implicit="yes">',
      '<measure number="4" implicit="yes"><print new-system="yes" staff-spacing="999"/>',
    )
    .replace(
      '<measure number="8" implicit="yes">',
      '<measure number="8" implicit="yes"><print new-page="yes"/>',
    );
  const parsed = readMusicXml(input);
  assert.equal(
    (parsed.xml.match(/<print new-system="yes"\/>/g) || []).length,
    2,
  );
  assert.equal(parsed.xml.includes("staff-spacing"), false);
  assert.deepEqual(parsed.song, readMusicXml(falk.xml).song);
});


test("Fraseringsbogar blir bevarte utan å slå saman ulike tonar", () => {
  const t = tracks.find(t => t.id === "jomfruva-ingebjor")!;
  const parsed = readMusicXml(t.xml, t.tempo, t.beat_unit);
  assert.equal((parsed.xml.match(/<slur type="start"/g) || []).length, 2);
  assert.equal((parsed.xml.match(/<slur type="stop"/g) || []).length, 2);
  assert.equal(parsed.song.events.length, JSON.parse(readFileSync(new URL("../../melodi/data/jomfruva-ingebjor.json", import.meta.url), "utf8")).events.length);
  assert.throws(() => readMusicXml(t.xml.replace('slur type="start"', 'slur type="invalid"')), /fraseringsboge/);
  assert.throws(() => readMusicXml(t.xml.replace('slur type="start" number="1"', 'slur type="start" number="99"')), /fraseringsboge/);
  assert.ok(!readMusicXml(t.xml.replace('slur type="start"', 'slur onclick="alert(1)" type="start"')).xml.includes("onclick"));
});

test("Fandango er éin melodi med bokas linjer, avslutningar og taktartsskifte", () => {
  const t = JSON.parse(readFileSync(new URL('../data/turdans-pilot.json', import.meta.url), 'utf8'))[0];
  const parsed = readMusicXml(t.xml, t.tempo, t.beat_unit);
  const order = parsed.song.measures.map(m => m.source_measure);
  assert.deepEqual(order, [1,...Array.from({length:8},(_,i)=>i+2),...Array.from({length:7},(_,i)=>i+2),10,...Array.from({length:8},(_,i)=>i+11),...Array.from({length:7},(_,i)=>i+11),19,...Array.from({length:8},(_,i)=>i+20),...Array.from({length:8},(_,i)=>i+20)]);
  assert.equal((parsed.xml.match(/new-system="yes"/g)||[]).length, 4);
  assert.match(parsed.xml, /<beats>3<\/beats>/);
  assert.equal(parsed.song.tempo_changes?.[0].quarter_tempo, 168);
  assert.deepEqual(readMusicXml(parsed.xml, t.tempo, t.beat_unit).song, parsed.song);
});
