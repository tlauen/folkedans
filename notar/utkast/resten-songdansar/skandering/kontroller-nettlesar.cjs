const {chromium}=require('playwright');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 const page=await browser.newPage({viewport:{width:1400,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const status=JSON.parse(fs.readFileSync(path.join(__dirname,'status.json'),'utf8'));
 fs.mkdirSync('/private/tmp/songdans-skandering/nettlesar',{recursive:true});
 for(const song of status){
  await page.goto('http://127.0.0.1:8766'+song.url);
  await page.waitForFunction(()=>document.querySelector('#scan-player')?.dataset.ready==='true');
  assert.equal(await page.locator('.scan-verse').count(),song.verses);
  assert.equal(await page.locator('.scan-start:disabled').count(),0);
  const check=await page.evaluate(()=>({duration:window.scanPlayer.song.duration,events:window.scanPlayer.song.events.length,cues:window.scanKaraoke.cues.length}));
  assert.equal(check.duration,song.duration);assert.ok(check.events>check.cues);
  await page.evaluate(()=>{const v=window.scanKaraoke.verses.at(-1);window.scanPlayer.position=v.start+v.duration/2;window.scanPlayer.paint();});
  const lastNumber=song.verse_numbers.at(-1);
  assert.equal(await page.locator('.is-current-verse').getAttribute('data-verse'),String(lastNumber));
  assert.ok(await page.locator('.is-singing').count()<=1);
  for(const verse of song.verse_numbers){
   await page.evaluate(number=>{const v=window.scanKaraoke.verses.find(v=>v.number===number);window.scanPlayer.position=v.start+1.5;window.scanPlayer.paint();},verse);
   assert.equal(await page.locator('.is-current-verse').getAttribute('data-verse'),String(verse));
   assert.equal(await page.locator('.note-position-marker:not([hidden])').count(),1,song.id+' notemarkør i vers '+verse);
  }
  const extensions=await page.evaluate(()=>window.scanKaraoke.verses.flatMap(v=>(v.score_extensions||[]).map(e=>({...e,verseStart:v.start}))));
  for(const extension of extensions){
   const markerIndex=async beat=>page.evaluate(beat=>{window.scanPlayer.position=beat;window.scanPlayer.paint();return document.querySelector('.note-position-marker').parentElement.dataset.noteIndex;},beat);
   const before=await markerIndex(extension.verseStart+extension.end-.01);
   assert.equal(await markerIndex(extension.verseStart+extension.end+extension.extra/2),before,song.id+' markør på lengd note');
   assert.notEqual(await markerIndex(extension.verseStart+extension.end+extension.extra+.1),before,song.id+' markør etter lenginga');
  }
  const optional=await page.evaluate(()=>window.scanKaraoke.verses.length && window.scanPlayer.song.events.filter(e=>e.optional_pickup));
  assert.ok(optional.every(e=>e.midi===null),song.id+' stille valfrie opptakter');
  if(optional.length){
   await page.locator('[data-note="pickup"]').selectOption('note');
   await page.waitForFunction(()=>window.scanPlayer.song.events.filter(e=>e.optional_pickup).every(e=>e.midi!==null));
   await page.locator('[data-note="pickup"]').selectOption('silence');
   await page.waitForFunction(()=>window.scanPlayer.song.events.filter(e=>e.optional_pickup).every(e=>e.midi===null));
  }
  await page.locator('.scan-verse').last().locator('.scan-source summary').click();
  await page.waitForFunction(()=>{const i=document.querySelector('.scan-verse:last-child .scan-source img');return i.complete&&i.naturalWidth>0;});
  await page.screenshot({path:'/private/tmp/songdans-skandering/nettlesar/'+song.id+'.png',fullPage:false});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,song.id+' mobilbreidde');
  await page.setViewportSize({width:1400,height:1000});
  await page.locator('.scan-start').last().click();
  await page.waitForTimeout(300);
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
 assert.deepEqual(errors,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
