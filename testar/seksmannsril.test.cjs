/* MusicXML playback must follow the book's pickup, two endings and two repeated strains. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');

test('Seksmannsril spelar opptakt, første/andre avslutning og begge repetisjonane',()=>{
  const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window;
  w.eval(fs.readFileSync(path.join(root,'skript/notar.js'),'utf8'));
  w.eval(fs.readFileSync(path.join(root,'folkedanspedia/seksmannsril-fra-asker/melodi.js'),'utf8'));
  const track=w.DANSEMELODIAR[0].tracks[0];
  const xml=fs.readFileSync(path.join(root,track.musicxml),'utf8');
  assert.equal(track.preview_xml,xml,'Prøvelytting og nedlasting skal bruke same notefil.');
  assert.equal(track.content_hash,createHash('sha256').update(xml).digest('hex'));
  const {song}=w.folkedansNotar.readMusicXml(xml,108,1);
  assert.equal(song.duration,64.5,'Halvt slag opptakt og to gonger to åttetaktsvek.');
  assert.equal(song.measures.length,33);
  assert.deepEqual(Array.from(song.measures,m=>m.source_measure),[
    1,2,3,4,5,6,7,8,9,2,3,4,5,6,7,8,10,
    11,12,13,14,15,16,17,18,11,12,13,14,15,16,17,18
  ]);
  const at=start=>song.events.filter(e=>e.start>=start&&e.start<start+2);
  assert.deepEqual(Array.from(song.events.slice(0,2),e=>[e.midi,e.duration]),[[62,.25],[66,.25]]);
  assert.deepEqual(Array.from(at(14.5),e=>e.midi),[74,74,74,62,66],'Første avslutning fører tilbake til A-veket.');
  assert.deepEqual(Array.from(at(30.5),e=>e.midi),[74,74,74,null],'Andre avslutning har pause før B-veket.');
  assert.deepEqual(Array.from(at(48.5),e=>e.midi),[78,74,78,74,78,81,79,78],'B-veket blir teke opp att.');
  dom.window.close();
});
