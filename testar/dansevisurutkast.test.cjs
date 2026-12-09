const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const draft = path.join(__dirname, '../notar/utkast/norske-dansevisur');
const read = name => JSON.parse(fs.readFileSync(path.join(draft, name), 'utf8'));

test('Garborg-registeret brukar utgåva som sidetala faktisk viser til', () => {
  const book = read('kjeldekart.json');
  assert.equal(book.year, 1923);
  assert.equal(book.item_id, 'fbaf04438dfe2aa363a48836dc604291');
  assert.equal(book.songs.length, 68);
  assert.equal(new Set(book.songs.map(s => s.row_id)).size, 68);
  assert.deepEqual(book.counts, {rows:68, own_score:57, internal_melody_reference:5, no_score_in_book:6});
  for (const s of book.songs) assert.equal(s.image_sequence, s.printed_page + 4);
  assert.equal(book.songs.find(s => s.title === 'Ormen lange (andre luten)').printed_page, 132);
  assert(book.songs.some(s => s.title === 'Ei gjente eg saag'));
  const sources = read('kjelder.json');
  assert.deepEqual(sources.map(s => s.printed_page), Array.from({length:168}, (_,i) => i+1));
  for (const s of sources) {
    assert.match(s.image_sha256, /^[0-9a-f]{64}$/);
    assert.match(s.alto_sha256, /^[0-9a-f]{64}$/);
    assert(s.image_url.includes('2011092708168_'));
  }
});

test('Lokal prøvelytting brukar berre manuelle avskrifter og dokumenterte meloditilvisingar', async () => {
  const {readMusicXml} = await import('../redaksjon/lib/musicxml.ts');
  const groups = read('provelytting.json');
  const songs = read('kjeldekart.json').songs;
  const scores = new Map();
  for (const group of groups) {
    assert.equal(group.preview, true);
    assert.equal(group.source_code, 'ND');
    assert(group.row_ids.length > 0);
    for (const t of group.tracks) {
      assert.equal(t.instrument, 'piano');
      assert.equal(crypto.createHash('sha256').update(t.preview_xml).digest('hex'), t.content_hash);
      assert.equal(fs.readFileSync(path.join(draft, t.musicxml), 'utf8'), t.preview_xml);
      assert.match(t.preview_xml, /<lyric /);
      assert(!t.preview_xml.includes('/private/tmp/'));
      const score = readMusicXml(t.preview_xml, t.tempo, t.beat_unit).song;
      assert(score.events.length > 0 && score.duration > 0);
      scores.set(t.id, score);
    }
  }
  for (const row of songs) {
    const actual = groups.filter(g => g.row_ids.includes(row.row_id)).flatMap(g => g.tracks.map(t => t.id));
    assert.deepEqual(actual.sort(), [...row.track_ids].sort(), row.title);
    if (row.source_kind.startsWith('no-score')) assert.equal(actual.length, 0, row.title);
  }
  const aasmund = scores.get('nd-aasmund-fraegdegjaevar');
  assert.equal(aasmund.duration, 33);
  assert(aasmund.events.some(n => Math.abs(n.start - 4.5) < 1e-8 && Math.abs(n.duration - 2.5) < 1e-8));
  const storebror = groups.find(g => g.id === 'nd-storebror-og-veslebror').tracks[0].preview_xml;
  assert.match(storebror, /<beats>2<\/beats>\s*<beat-type>4<\/beat-type>/);
  assert.match(storebror, /<time-modification>/);
  assert.match(storebror, /<fermata/);
  assert.match(storebror, /<inverted-mordent/);
  const ormen = groups.find(g => g.id === 'nd-ormen-lange').tracks[0].preview_xml;
  assert.match(ormen, /<beat-unit>half<\/beat-unit>/);
  const draum = songs.find(s => s.printed_page === 115);
  assert.equal(draum.track_ids.length, 4);
  const maidans = groups.find(g => g.id === 'nd-maidans').tracks[0].preview_xml;
  assert.match(maidans, /<clef-octave-change>-1<\/clef-octave-change>/);
  const harald = songs.find(s => s.printed_page === 124);
  assert.equal(harald.status, 'awaiting-rhythm-review');
  assert.deepEqual(harald.track_ids, []);
});
