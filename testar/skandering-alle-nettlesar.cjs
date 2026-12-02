const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});
 const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
 const root=path.resolve(__dirname,'..');
 const server=http.createServer(async(req,res)=>{
  try {
   let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
   if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
   const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.musicxml':'application/xml'};
   res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'}).end(await fs.readFile(file));
  }catch{res.writeHead(404).end()}
 });
 if(!process.env.FOLKEDANS_BASE_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.FOLKEDANS_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 try{
 for(const [slug,count,duration] of [['falkvord-lommannsson',9,297],['villemann-og-magnill',30,960],['horpa',33,810]]){
  const page=await browser.newPage({viewport:{width:1300,height:1000}}),errors=[],writes=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/melodies/'))writes.push(r.url());});
  await page.route('**/gateway.umami.is/**',r=>r.abort());
  await page.addInitScript(()=>{window.played=[];const f=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(){const s=f.call(this),start=s.start.bind(s);s.start=(...a)=>{window.played.push({start:a[0],rate:s.playbackRate.value});return start(...a)};return s}});
  await page.goto(`${base}/melodi/${slug}/heile-songen/`);
  await page.waitForFunction(()=>document.getElementById('scan-player')?.dataset.ready==='true');
  const data=await page.evaluate(async()=>await(await fetch(new URL('vers.json?v=20261202-14',location.href))).json());
  assert.equal(data.karaoke.verses.length,count);assert.equal(await page.locator('.scan-verse').count(),count);assert.equal(await page.locator('[data-note=seek]').getAttribute('max'),String(duration));
  assert.equal(await page.locator('[data-note=variant]').isVisible(),false);
  for(const verse of data.karaoke.verses){
   const tokens=verse.lines.flatMap(l=>l.tokens).filter(t=>t.kind==='syllable');
   for(const t of [tokens[0],tokens.at(-1)]){
    await page.locator('[data-note=seek]').evaluate((n,b)=>{n.value=b;n.dispatchEvent(new Event('input'));},(t.start+t.end)/2);
    assert.equal(await page.locator('.is-singing').getAttribute('data-start'),String(t.start));
    assert.equal(await page.locator('.is-current-verse').getAttribute('data-verse'),String(verse.number));
   }
  }
  if(slug==='horpa'){
   assert.equal(await page.locator('.scan-secondary-score svg').count()>0,true);
   for(const n of [19,20,22,23,24,25,27,28,32,33]){
    const verse=data.karaoke.verses[n-1];
    assert.equal(verse.track_id,`horpa-tone-${[20,21,22,25,26,27,33].includes(n)?2:1}`);
    const t=verse.lines[0].tokens.find(t=>t.kind==='syllable');
    await page.locator('[data-note=seek]').evaluate((e,b)=>{e.value=b;e.dispatchEvent(new Event('input'));},t.start+.1);
    const active=verse.track_id.endsWith('2')?'.scan-secondary-score':'.note-score';
    assert.ok(await page.locator(`${active} [data-current-note]`).count()>0,`marker tune ${verse.track_id}`);
   }
  }
  assert.equal(await page.locator('[data-note=pickup]').inputValue(),'silence');
  await page.evaluate(()=>window.scanPlayer.stop());
  await page.getByRole('button',{name:'Spel heile songen',exact:true}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.played.length),data.karaoke.events.filter(e=>e.midi!==null&&!e.optional_pickup).length);
  await page.getByRole('button',{name:'Stopp',exact:true}).click();
  await page.locator('[data-note=pickup]').selectOption('note');
  await page.waitForFunction(()=>!document.querySelector('[data-note=pickup]').disabled);
  assert.ok(await page.evaluate(()=>window.scanPlayer.song.events.filter(e=>e.optional_pickup).every(e=>e.midi!==null)));
  await page.locator('[data-note=pickup]').selectOption('silence');
  await page.waitForFunction(()=>!document.querySelector('[data-note=pickup]').disabled);
  const mismatch=await page.evaluate(()=>window.scanPlayer.song.events.filter(e=>e.optional_pickup&&e.midi!==null).length);assert.equal(mismatch,0);
  const sung=data.karaoke.verses.filter(v=>!v.optional_pickup);
  for(const v of sung){assert.notEqual(await page.evaluate(start=>window.scanPlayer.song.events.find(e=>e.start===start).midi,v.start),null);}
  const last=data.karaoke.verses.at(-1);
  await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:`Spel frå vers ${last.number}`,exact:true}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('.is-current-verse')?.dataset.verse===String(window.scanKaraoke.verses.length));
  await page.waitForFunction(()=>{const e=document.querySelector('.is-singing');if(!e)return false;const r=e.getBoundingClientRect(),c=document.querySelector('.note-controls').getBoundingClientRect();return r.top>=c.bottom&&r.bottom<=innerHeight});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.screenshot({path:`/tmp/karaoke-${slug}-mobil.png`});
  const urls=[...new Set(data.karaoke.verses.map(v=>v.source_image))];
  for(const src of urls){const response=await page.request.get(new URL(src,base).href);assert.equal(response.status(),200,src);}
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const accessibility=await page.evaluate(async()=>(await axe.run(document.querySelector('main'))).violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id));
  assert.deepEqual(accessibility,[],slug+' accessibility');
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
  console.log('OK',slug,count,'vers',duration,'firedelar, piano, markør, opptakter, versstart, kjeldebilete og mobil');await page.close();
 }
 }finally{await browser.close();if(server.listening)await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
