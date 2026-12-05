// Check every exported draft against its manually entered timeline.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {readMusicXml} from '../redaksjon/lib/musicxml.ts';
const directory=new URL('../notar/utkast/resten-songdansar/',import.meta.url);
const source=JSON.parse(fs.readFileSync(new URL('songdansar.json',directory),'utf8'));
let checked=0,unclear=0;
for(const track of source.tracks){
 const xml=fs.readFileSync(new URL('musicxml/'+track.id+'.musicxml',directory),'utf8');
 const parsed=readMusicXml(xml,track.tempo,track.beat_unit);
 assert.equal((xml.match(/<lyric /g)||[]).length,track.lyrics.flat().filter(Boolean).length,track.id+' lyrics');
 assert.ok(xml.includes(`<fifths>${track.key_fifths}</fifths>`),track.id+' key');
 const tripletNotes=(xml.match(/<time-modification>/g)||[]).length;
 assert.equal((xml.match(/<tuplet type="start"/g)||[]).length,tripletNotes/3,track.id+' synlege triolmerke');
 assert.equal((xml.match(/<tuplet type="stop"/g)||[]).length,tripletNotes/3,track.id+' avslutta triolmerke');
 if(track.uncertainties.length){unclear++;continue;}
 const timeline=JSON.parse(fs.readFileSync(new URL('tidslinjer/'+track.id+'.json',directory),'utf8'));
 assert.ok(Math.abs(parsed.song.duration-timeline.duration)<1e-7,track.id+' duration');
 const timed=parsed.song.events;
 assert.equal((xml.match(/<grace /g)||[]).length,(track.grace_notes||[]).length,track.id+' grace notes');
 assert.equal(timed.length,timeline.events.length,track.id+' number of notes');
 for(const [i,note] of timed.entries()){
  const expected=timeline.events[i];
  assert.equal(note.midi,expected.midi,track.id+' pitch '+i);
  assert.ok(Math.abs(note.start-expected.start)<1e-7,track.id+' start '+i);
  assert.ok(Math.abs(note.duration-expected.duration)<1e-7,track.id+' length '+i);
 }
 const roundtrip=readMusicXml(parsed.xml,track.tempo,track.beat_unit);
 assert.deepEqual(roundtrip.song,parsed.song,track.id+' normalized score');
 checked++;
}
const status=JSON.parse(fs.readFileSync(new URL('status.json',directory),'utf8'));
assert.equal(status.new_tracks,checked);
assert.equal(status.unresolved_tracks,unclear);
assert.equal(status.songs.length,status.total_songs);
assert.equal(status.songs.filter(song=>song.status==='ikkje avskrive').length,0,'Alle songane i boka skal vere førte');
console.log(`OK: ${checked} kontrollerte MusicXML-filer; ${unclear} tydeleg merkte uavklarte avskrifter.`);
