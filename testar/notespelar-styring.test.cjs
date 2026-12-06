const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
test('Tastatur flyttar mellom notar og vernar skjemafelt; noteklikk startar på vald plass', async () => {
  const dom = new JSDOM('<div id="player"></div>', {url:'https://example.org/', runScripts:'outside-only', pretendToBeVisual:true});
  const w = dom.window;
  try {
    let options;
    w.URL.createObjectURL = () => "blob:test";
    w.URL.revokeObjectURL = () => {};
    w.fetch = async () => ({ok:true, text:async () => '<score/>'});
    const song = {tempo:80, beat_unit:1, duration:4, events:[{start:0,midi:60},{start:1,midi:62},{start:2.5,midi:64}], measures:[{start:0,duration:4}]};
    w.folkedansNotar = {readMusicXml:()=>({song,xml:'<score/>'}), createScore:async (el,xml,root,opts) => {
      options = opts;
      return {paint(){},destroy(){}};
    }};
    w.danseMelodiar = {root:new URL('https://example.org/'),groups:[]};
    w.eval(fs.readFileSync(path.join(root,'skript/notespelar.js'),'utf8'));
    const element = w.document.querySelector('#player');
    const player = w.danseMelodiPlayer.mount(element,{id:'test',title:'Test',preview:true,tracks:[{id:'test',preview_xml:'<score/>',tempo:80,beat_unit:1,score_images:[]}]});
    await new Promise(resolve=>setImmediate(resolve));
    assert(player.song);
    const key = (name,target=element) => target.dispatchEvent(new w.KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true}));
    key('ArrowRight'); assert.equal(player.position,1);
    key('ArrowRight'); assert.equal(player.position,2.5);
    key('ArrowLeft'); assert.equal(player.position,1);
    key('End'); assert.equal(player.position,4);
    key('Home'); assert.equal(player.position,0);
    key('ArrowRight',player.controls['tempo-value']); assert.equal(player.position,0);
    let plays=0;
    player.play=()=>{plays++;player.playing=true;};
    key(' '); assert.equal(plays,1);
    // Avoid audio clocks in this isolated interaction test.
    player.playing=false;
    options.onSeek(2.5);
    assert.equal(player.position,2.5);
    assert.equal(plays,2);
    assert.equal(w.document.activeElement,element);
    player.playing=false;
    player.destroy();
  } finally { dom.window.close(); }
});

test('Skanderingsord startar på rett staving i rett vers', async () => {
  const dom = new JSDOM('<p id="scan-status"></p><div id="scan-player"></div><section id="scan-lyrics"><ol id="scan-verses"></ol></section>', {url:'https://example.org/melodi/test/heile-songen/',runScripts:'outside-only'});
  const w=dom.window;
  try {
    const data=JSON.parse(fs.readFileSync(path.join(root,'melodi/falkvord-lommannsson/heile-songen/vers.json'),'utf8'));
    w.fetch=async url=>({ok:!String(url).includes('/api/'),json:async()=>data});
    w.folkedansNotar={readMusicXml:()=>({song:{duration:33}})};
    let options,selected,plays=0;
    w.danseMelodiar={root:new URL('https://example.org/')};
    w.danseMelodiPlayer={mount(host,group,preferred,opts){
      options=opts;
      host.innerHTML='<div class="note-controls"></div><span data-note="source"></span><div class="note-score"></div><details class="note-original"><summary></summary></details><a data-note="musicxml"><span></span></a>';
      host.tabIndex=0;
      return {element:host,seekTo:beat=>{selected=beat;},play:()=>{plays++;},playing:false};
    }};
    w.eval(fs.readFileSync(path.join(root,'skript/skandering.js'),'utf8'));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(w.document.querySelector('#scan-status').textContent,'');
    await options.onReady();
    const token=data.karaoke.verses[1].lines.flatMap(line=>line.tokens).find(token=>token.kind==='syllable');
    const button=w.document.querySelector(`#vers-2 button.scan-syllable[data-start="${token.start}"]`);
    assert(button);
    assert.equal(button.disabled,false);
    button.click();
    assert.equal(selected,token.start);
    assert.equal(plays,1);
    assert.equal(w.document.activeElement,w.document.querySelector('#scan-player'));
    assert.match(button.getAttribute('title'),/vers 2/);
  } finally {dom.window.close();}
});
