const {chromium}=require('playwright');
const http=require('node:http');
const root=require('node:path').resolve(__dirname,'..');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
(async()=>{
 const server=http.createServer((req,res)=>{try{let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))throw Error();if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');const type={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.musicxml':'application/xml','.jpg':'image/jpeg','.mp3':'audio/mpeg'}[path.extname(file)];res.setHeader('content-type',type||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.FOLKEDANS_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 const page=await browser.newPage({viewport:{width:1400,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/melodies/**',r=>r.fulfill({status:404,body:'{}',contentType:'application/json',headers:{'access-control-allow-origin':'*'}}));
 await page.route('**/gateway.umami.is/**',r=>r.abort());
 const sources=JSON.parse(fs.readFileSync(path.join(root,'notar/songdansar.json'),'utf8'));
 const belongs=(t,g)=>t.group_id===g.id||(!t.group_id&&t.table_page===g.table_page);
 const groups=sources.songs;
 const status=[];
 for(const group of groups){
  await page.goto(base+'/melodi/'+group.id+'/');
  await page.waitForFunction(()=>!document.querySelector('[data-note="play"]')?.disabled);
  const tracks=sources.tracks.filter(t=>belongs(t,group));
  for(const track of tracks){
   await page.locator('[data-note="variant"]').selectOption(track.id,{force:true});
   await page.waitForFunction(()=>!document.querySelector('[data-note="play"]').disabled);
   const check=await page.evaluate(()=>{const seek=document.querySelector('[data-note="seek"]');seek.value=Number(seek.max)*.8;seek.dispatchEvent(new Event('input'));return {xml:document.querySelector('[data-note="musicxml"]').href};});
   assert.ok(await page.locator('.note-position-marker:not([hidden])').count(),track.id+' sein markør');
   if(track.optional_inner_notes?.length){
    await page.locator(".note-settings > summary").click();
    assert.equal(await page.locator('[data-note="pickup-label"]').isVisible(),true);
    await page.locator('[data-note="pickup"]').selectOption('note');
    await page.waitForFunction(()=>!document.querySelector('[data-note="play"]').disabled);
    await page.locator('[data-note="pickup"]').selectOption('silence');
    await page.waitForFunction(()=>!document.querySelector('[data-note="play"]').disabled);
    await page.locator(".note-settings > summary").click();
   }
  }
  await page.locator('.note-original summary').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-note="scores"] img')].every(i=>i.complete&&i.naturalWidth));
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,group.id+' mobil');
  await page.setViewportSize({width:1400,height:1000});
  const folder=path.join(root,'melodi',group.id,'heile-songen');
  if(!['falkvord-lommannsson','villemann-og-magnill','horpa'].includes(group.id)&&fs.existsSync(folder))for(const relative of fs.readdirSync(folder,{recursive:true}).filter(p=>p.endsWith('vers.json'))){const data=JSON.parse(fs.readFileSync(path.join(folder,relative),'utf8'));status.push({id:data.tracks[0].id,url:'/melodi/'+group.id+'/heile-songen/'+relative.replace('vers.json',''),verses:data.karaoke.verses.length,verse_numbers:data.karaoke.verses.map(v=>v.number),duration:data.karaoke.duration});}
  console.log('OK førstevers',group.id);
 }
 assert.equal(groups.length,112);assert.equal(status.length,36);
 const snapshots=path.join(require('node:os').tmpdir(),'songdans-skandering','nettlesar');
 fs.mkdirSync(snapshots,{recursive:true});
 for(const song of status){
  await page.goto(base+song.url);
  await page.waitForFunction(()=>document.querySelector('#scan-player')?.dataset.ready==='true');
  assert.equal(await page.locator('.scan-verse').count(),song.verses);
  assert.equal(await page.locator('.scan-start:disabled').count(),0);
  const check=await page.evaluate(()=>({duration:window.scanPlayer.song.duration,events:window.scanPlayer.song.events.length,cues:window.scanKaraoke.cues.length}));
  assert.equal(check.duration,song.duration);assert.ok(check.events>0 && check.cues>0,song.id+' tonar og stavingsmarkørar');
  await page.evaluate(()=>{const v=window.scanKaraoke.verses.at(-1);window.scanPlayer.position=v.start+v.duration/2;window.scanPlayer.paint();});
  const lastNumber=song.verse_numbers.at(-1);
  assert.equal(await page.locator('.is-current-verse').getAttribute('data-verse'),String(lastNumber));
  assert.ok(await page.locator('.is-singing').count()<=1);
  for(const verse of song.verse_numbers){
   await page.evaluate(number=>{const v=window.scanKaraoke.verses.find(v=>v.number===number);window.scanPlayer.position=v.start+1.5;window.scanPlayer.paint();},verse);
   assert.equal(await page.locator('.is-current-verse').getAttribute('data-verse'),String(verse));
   assert.equal(await page.locator('.note-position-marker:not([hidden])').count(),1,song.id+' notemarkør i vers '+verse);
  }
  const extensions=await page.evaluate(()=>window.scanKaraoke.verses.flatMap(v=>v.score_extensions||[]));
  // The complete inverse time mapping, including shortened notes, is checked in skandering-tidskart.test.cjs.
  const optional=await page.evaluate(()=>window.scanKaraoke.verses.length && window.scanPlayer.song.events.filter(e=>e.optional_pickup));
  assert.ok(optional.every(e=>e.midi===null),song.id+' stille valfrie opptakter');
  if(optional.length){
   await page.locator(".note-settings > summary").click();
   await page.locator('[data-note="pickup"]').selectOption('note');
   await page.waitForFunction(()=>window.scanPlayer.song.events.filter(e=>e.optional_pickup).every(e=>e.midi!==null));
   await page.locator('[data-note="pickup"]').selectOption('silence');
   await page.waitForFunction(()=>window.scanPlayer.song.events.filter(e=>e.optional_pickup).every(e=>e.midi===null));
   await page.locator(".note-settings > summary").click();
  }
  await page.locator('.scan-verse').last().locator('.scan-source summary').click();
  await page.waitForFunction(()=>{const i=document.querySelector('.scan-verse:last-child .scan-source img');return i.complete&&i.naturalWidth>0;});
  await page.screenshot({path:path.join(snapshots,song.id+'.png'),fullPage:false});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,song.id+' mobilbreidde');
  await page.setViewportSize({width:1400,height:1000});
  await page.locator('.scan-start').last().click();
  // Audio samples load asynchronously; wait for playback to reach the chosen verse.
  await page.waitForFunction(number=>{const p=window.scanPlayer;const v=window.scanKaraoke.verses.at(-1);return p.playing && p.currentPosition()>v.start+.05 && document.querySelector('.is-current-verse')?.dataset.verse===String(number);},lastNumber);
  assert.equal(await page.locator('.is-current-verse').getAttribute('data-verse'),String(lastNumber));
  await page.evaluate(()=>window.scanPlayer.pause());
  if(extensions.length){
   await page.evaluate(()=>{const p=window.scanPlayer;p.position=p.song.duration-.1;p.paint();p.play();});
   await page.waitForFunction(()=>!window.scanPlayer.playing);
   assert.equal(await page.evaluate(()=>window.scanPlayer.position),0);
   assert.equal(await page.evaluate(()=>window.scanPlayer.controls.status.textContent),'Songen er ferdig.');
  }
  console.log('OK',song.id,song.verses,'vers',check.events,'tonar/pausar');
 }
 assert.deepEqual(errors,[]);await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
