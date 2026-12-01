const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
for(const route of ['lydopptak','alfabetisk','tsb','gruppe/naturmytiske','beiarblakken','beiarblakken/oppskrift25'])test('Lydgrupper og brytar: '+route,async()=>{
  let enabled=false;
  const requests=[];
  const recordings=['A039','D294','D294'].map((tsb,i)=>({tsb,title:'Test '+i,singer:'Test',place:'Test',file_url:'https://example.org/a.mp3',source_page:'https://example.org',source_url:'https://example.org'}));
  const dom=new JSDOM(fs.readFileSync(path.join(root,'ballade',route,'index.html'),'utf8'),{url:'https://local.test/ballade/'+route+'/',runScripts:'outside-only'});
  const w=dom.window;
  try {
    w.HTMLMediaElement.prototype.pause=function(){};w.HTMLMediaElement.prototype.load=function(){};
    w.fetch=async url=>{requests.push(url);return {ok:true,json:async()=>String(url).includes('/api/audio')?{enabled,recordings,ballads:[{title:'Signelita',tsb:'D294',url:'/ballade/signelita/'}]}:JSON.parse(fs.readFileSync(root+url,'utf8'))};};
    w.eval(fs.readFileSync(path.join(root,'ballade/lyd.js'),'utf8'));await w.balladeAudio.ready;
    assert.equal(requests.length,1,'Avslått lyd skal berre kontrollere lydtenesta');
    enabled=true;await w.balladeAudio.refresh();
    if(route==='lydopptak'){
      assert.equal(w.document.querySelectorAll('.lyd-gruppe').length,2);
      assert.equal(w.document.querySelectorAll('#lyd-D294 audio').length,2);
      assert.equal(w.document.querySelector('#lyd-A039 h3 a').getAttribute('href'),'/ballade/beiarblakken/');
    }else if(route==='beiarblakken/oppskrift25')assert.equal(w.document.querySelectorAll('audio').length,0);
    else if(route==='beiarblakken'){
      assert.equal(w.document.querySelectorAll('audio').length,1);
      assert.equal(w.document.querySelectorAll('[data-lyd-icon]').length,0,'Oppskriftslenkjer skal ikkje ha lydikon');
    }
    else assert.equal(w.document.querySelector('[data-lyd-icon="A039"]').getAttribute('href'),'/ballade/beiarblakken/#lydopptak');
    enabled=false;await w.balladeAudio.refresh();assert.equal(w.document.querySelectorAll('[data-lyd-icon], audio').length,0);
  }finally{w.close();}
});


test('NFM: 11 opptak på åtte balladesider med rett kjelde og D061B',async()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'redaksjon/data/nfm-lydopptak.json'),'utf8'));
  assert.equal(manifest.recordings.length,11);
  const routes=new Set(manifest.recordings.map(r=>r.ballad_url));
  assert.equal(routes.size,8);
  const crypto=require('node:crypto');
  for(const r of manifest.recordings){
    const bytes=fs.readFileSync(path.join(root,r.file_path));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),r.sha256);
    assert.equal(bytes.length,r.bytes);
  }
  for(const route of routes){
    const dom=new JSDOM(fs.readFileSync(path.join(root,route,'index.html'),'utf8'),{url:'https://local.test'+route,runScripts:'outside-only'});
    const w=dom.window;
    try{
      let enabled=true;
      w.HTMLMediaElement.prototype.pause=function(){};w.HTMLMediaElement.prototype.load=function(){};
      w.fetch=async url=>({ok:true,json:async()=>String(url).includes('/api/audio')?{enabled,recordings:manifest.recordings,ballads:[]}:JSON.parse(fs.readFileSync(root+url,'utf8'))});
      w.eval(fs.readFileSync(path.join(root,'ballade/lyd.js'),'utf8'));await w.balladeAudio.ready;
      const expected=manifest.recordings.filter(r=>r.ballad_url===route);
      assert.equal(w.document.querySelectorAll('audio').length,expected.length,route);
      for(const credit of w.document.querySelectorAll('.lyd-kjelde')){
        assert.equal(credit.textContent,'Kjelde: Norsk folkemusikksamling / Nasjonalbiblioteket');
        assert.equal(credit.querySelectorAll('a').length,0,'Ingen oppdikta kjeldelenkjer');
      }
      for(const audio of w.document.querySelectorAll('audio'))assert.ok(expected.some(r=>r.file_url===audio.getAttribute('src')));
      enabled=false;await w.balladeAudio.refresh();assert.equal(w.document.querySelectorAll('audio').length,0);
    }finally{w.close();}
  }
});
