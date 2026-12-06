const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');

test('Notar blir knytte til rett bok, side og namneform',()=>{
  const dom=new JSDOM('',{url:'https://example.org/prosjekt/',runScripts:'outside-only'});
  const w=dom.window;
  w.eval(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'));
  const script=w.document.createElement('script');script.src='https://example.org/prosjekt/skript/melodi-register.js';
  Object.defineProperty(w.document,'currentScript',{value:script});
  w.eval(fs.readFileSync(path.join(root,'skript/melodi-register.js'),'utf8'));
  const register=w.danseMelodiar;
  const row={namn:'  Falkvord Lommannsson ',kjelde:'NF:S',sidetal:'120'};
  assert.equal(register.forRow(row).id,'falkvord-lommannsson');
  assert.equal(register.forRow({...row,kjelde:'ND'}),undefined);
  assert.equal(register.forRow({...row,sidetal:'121'}),undefined);
  assert.equal(register.forRow({...row,namn:'Ein annan song'}),undefined);
  assert.equal(register.forRow({namn:'Nordlandsvisa',kjelde:'NF:S',sidetal:'183'}).id,'nordlandsvisa');
  assert.equal(register.forRow({namn:'Ormen lange',kjelde:'NF:S',sidetal:'282'}).tracks.length,3);
  assert.equal(register.url(register.forRow(row)),'https://example.org/prosjekt/melodi/falkvord-lommannsson/');
  dom.window.close();
});

test('Falkvord koplar boknotar, MusicXML og markør til same avspelingsposisjon',async()=>{
  const dom=new JSDOM('<div data-note-song="falkvord-lommannsson"></div>',{url:'https://example.org/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;
  w.fetch=async url=>{if(new URL(url).hostname!=='example.org')throw Error('Isolert test');return {ok:true,text:async()=>fs.readFileSync(path.join(root,new URL(url).pathname),'utf8')};};
  w.eval(fs.readFileSync(path.join(root,'skript/notar.js'),'utf8'));
  const readMusicXml=w.folkedansNotar.readMusicXml;
  w.folkedansNotar={...w.folkedansNotar,readMusicXml,createScore:async el=>({paint:beat=>{el.dataset.beat=beat;},destroy:()=>{}})};
  w.eval(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'));
  w.danseMelodiar={root:new URL('https://example.org/'),groups:w.DANSEMELODIAR};
  w.eval(fs.readFileSync(path.join(root,'skript/notespelar.js'),'utf8'));
  await new Promise(resolve=>setImmediate(resolve));
  const control=name=>w.document.querySelector(`[data-note="${name}"]`);
  assert.equal(control('status').textContent,'Klar til avspeling.');
  assert.equal(control('phrase').hidden,true);
  assert.equal(control('scores').querySelector('img').src,'https://example.org/melodi/notar/falkvord-lommannsson.jpg');
  assert.equal(control('scores').querySelector('a'),null);
  assert.equal(w.document.querySelectorAll('a[href*="nb.no/items/"]').length,1);
  assert.equal(control('page').hidden,true);
  assert.equal(control('generation').textContent,'Notane er KI-genererte 1. desember 2026 av Codex (gpt-6.1-sol), basert på den oppgjevne bokkjelda.');
  assert.match(control('musicxml').href,/falkvord-lommannsson\.musicxml\?v=/);
  for(const [beat,phrase] of [[.5,'Det var Torstein'],[3.5,'Davidsson, han'],[30.5,'jomfru.']]){
    control('seek').value=beat;control('seek').dispatchEvent(new w.Event('input'));
    assert.equal(control('notation').firstElementChild.dataset.beat,String(beat));
  }
  control('stop').dispatchEvent(new w.Event('click'));
  assert.equal(control('phrase').hidden,true);
  assert.equal(control('pickup-label').hidden,false);
  const original=readMusicXml(fs.readFileSync(path.join(root,'melodi/data/falkvord-lommannsson.musicxml'),'utf8'),80,1.5);
  const silent=readMusicXml(w.folkedansNotar.withSilentPickup(original.xml),80,1.5);
  assert.equal(silent.song.events[0].midi,null);
  assert.equal(original.song.events[0].midi,69);
  assert.equal(silent.song.duration,original.song.duration);
  assert.equal(silent.song.events[1].start,.5);
  assert.deepEqual(silent.song.events.slice(1),original.song.events.slice(1));
  control('seek').value='6.5';control('seek').dispatchEvent(new w.Event('input'));
  control('pickup').value='silence';control('pickup').dispatchEvent(new w.Event('change'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(control('seek').value,'6.5','Changing pickup retains the playback position.');
  assert.equal(control('play').disabled,false);

  dom.window.close();
});

test('Redaksjonell prøvelytting brukar same spelar, notevising og piano som nettsida',()=>{
  for(const file of ['skript/notar.js','skript/notespelar.js','skript/vendor/osmd.min.js','stilar/notespelar.css']){
    assert.deepEqual(fs.readFileSync(path.join(root,file)),fs.readFileSync(path.join(root,'redaksjon/public',file)),file);
  }
  for(const file of fs.readdirSync(path.join(root,'melodi/piano'))){
    assert.deepEqual(fs.readFileSync(path.join(root,'melodi/piano',file)),fs.readFileSync(path.join(root,'redaksjon/public/melodi/piano',file)),file);
  }
});


test('Notekreditering følgjer spelt versjon og blir tømd ved fallback',async()=>{
  const dom=new JSDOM('<div id="player"></div>',{url:'https://example.org/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  let available=true;
  w.fetch=async url=>{
    const u=new URL(url);
    if(u.pathname.endsWith('/summary'))throw Error('Isolert test');
    if(u.hostname!=='example.org'){
      if(!available)throw Error('Utilgjengeleg');
      return {ok:true,json:async()=>({revision:'approved-test',score_update:{date:'2026-12-04T12:00:00Z',person:'Test <redaktør>'}})};
    }
    return {ok:true,text:async()=>fs.readFileSync(path.join(root,u.pathname),'utf8')};
  };
  w.eval(fs.readFileSync(path.join(root,'skript/notar.js'),'utf8'));
  w.folkedansNotar.createScore=async()=>({paint(){},destroy(){}});
  w.eval(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'));
  w.danseMelodiar={root:new URL('https://example.org/'),groups:[]};
  w.eval(fs.readFileSync(path.join(root,'skript/notespelar.js'),'utf8'));
  const group=w.DANSEMELODIAR[0],player=w.danseMelodiPlayer.mount(w.document.querySelector('#player'),group);
  await player.load(group.tracks[0].id);
  const credit=w.document.querySelector('[data-note="score-update"]');
  assert.match(w.document.querySelector('.note-credit').textContent,/KI-genererte .*basert på den oppgjevne bokkjelda/);
  assert.equal(credit.textContent,'Notane blei oppdaterte 4. desember 2026 av Test <redaktør>.');
  assert.equal(credit.children.length,0,'Names are text, never HTML');
  assert.equal(credit.hidden,false);
  available=false;
  await player.load(group.tracks[0].id);
  assert.equal(credit.hidden,true);
  assert.equal(credit.textContent,'','Fallback must not credit a previous editor');
  player.destroy();dom.window.close();
});

test('Temposkifte bevarer lydtid, søking og relativ tempojustering',async()=>{
 const dom=new JSDOM('<div id="host"></div>',{url:'https://example.org/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;
 w.danseMelodiar={root:new URL('https://example.org/'),groups:[]};
 w.eval(fs.readFileSync(path.join(root,'skript/notespelar.js'),'utf8'));
 const player=w.danseMelodiPlayer.mount(w.document.querySelector('#host'),{id:'test',title:'Test',preview:true,tracks:[{id:'test',preview_xml:'x'}]});
 player.song={tempo:100,beat_unit:1,duration:20,tempo_changes:[{start:10,quarter_tempo:168}]};player.tempo=100;
 assert.equal(player.performanceTime(10),6);
 assert.ok(Math.abs(player.performanceTime(20)-(6+600/168))<1e-8);
 assert.ok(Math.abs(player.performanceBeat(player.performanceTime(15))-15)<1e-8);
 player.tempo=50;
 assert.ok(Math.abs(player.performanceTime(20)-2*(6+600/168))<1e-8);
 player.song.tempo_changes=[{start:0,quarter_tempo:120}];
 assert.equal(player.performanceTime(10),12,'Source tempo does not override chosen tempo');
 player.destroy();dom.window.close();
});
