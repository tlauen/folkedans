/* Prototype navigation, source separation and real scansion timing. No writes. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {tmpdir}=require('node:os');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});
 const root=path.resolve(__dirname,'..');
 const server=http.createServer(async(req,res)=>{
  try{
   let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
   if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
   const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.mp3':'audio/mpeg','.musicxml':'application/xml'};
   res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'}).end(await fs.readFile(file));
  }catch{res.writeHead(404).end();}
 });
 if(!process.env.FOLKEDANS_BASE_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.FOLKEDANS_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 const page=await browser.newPage({viewport:{width:1280,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/melodies/**',route=>route.fulfill({json:{tempo:80,beat_unit:1.5}}));
 try{
  await page.goto(base+'/folkedanspedia/');
  await page.getByRole('searchbox').fill('Roland og Magnus kongen');
  assert.equal(await page.locator('.dance-card:visible').count(),1);
  await page.locator('.dance-card:visible').click();
  await page.waitForFunction(()=>document.querySelector('[data-note=play]')?.disabled===false);
  await page.locator('#source').selectOption('nd');
  assert.equal(await page.locator('#melodi').isVisible(),false);
  assert.equal(await page.locator('a[href="syng-med/"]:visible').count(),0);
  assert.match(await page.locator('#ord').innerText(),/Dvergefienden/i);
  assert.doesNotMatch(await page.locator('#ord').innerText(),/jallar/);
  assert.equal(await page.locator('#balladearkivet').isVisible(),true);
  await page.locator('#source').selectOption('nfs');
  assert.equal(await page.locator('#melodi').isVisible(),true);
  const archive=page.locator('#balladearkivet');
  const tsb=await archive.getAttribute('data-ballad-tsb');
  const index=JSON.parse(await fs.readFile(path.join(root,'ballade/sok-oppskrifter.json'),'utf8'));
  const versions=index.filter(row=>row.tsb===tsb);
  assert.equal(versions.length,50);
  assert.equal(await archive.isVisible(),true);
  for(const href of await archive.locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('href')))){
   assert.ok(href==='/ballade/roland_og_magnus_kongjen/'||versions.some(row=>row.url===href),href);
   const response=await page.request.get(base+href);
   assert.equal(response.status(),200,href);
   assert.match(await response.text(),/Roland og Magnus kongjen/);
  }
  await archive.screenshot({path:path.join(tmpdir(),'folkedanspedia-balladearkivet.png')});
  const glossary=page.locator('#ord [data-source="nfs"]');
  assert.equal(await glossary.locator('dl').count(),1);
  await glossary.locator('summary').click();
  const words=await glossary.locator('dt').allTextContents();
  assert.equal(words.length,46);
  assert.equal(new Set(words.map(word=>word.trim())).size,46);
  assert.equal(await page.locator('.media-youtube img').count(),1);
  assert.equal(await page.locator('.media-soundcloud img').count(),1);
  await page.locator('.media-link img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
  await page.locator('#ord').screenshot({path:path.join(tmpdir(),'folkedanspedia-ord-kompakt.png')});
  await page.locator('#film').screenshot({path:path.join(tmpdir(),'folkedanspedia-media.png')});
  await page.screenshot({path:path.join(tmpdir(),'folkedanspedia-roland-desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.join(tmpdir(),'folkedanspedia-roland-mobile.png'),fullPage:true});
  await page.goto(base+'/folkedanspedia/roland-og-magnus-kongjen/syng-med/');
  await page.waitForFunction(()=>document.querySelector('#scan-player')?.dataset.ready==='true');
  assert.equal(await page.locator('.scan-verse').count(),28);
  await page.locator('#vers-1 .scan-source summary').click();
  assert.ok(await page.locator('#vers-1 .scan-source-crop').evaluate(el=>el.getBoundingClientRect().width<=520));
  assert.doesNotMatch(await page.locator('#scan-verses').innerText(),/Røn/);
  assert.match(await page.locator('#scan-verses').innerText(),/Ron/);
  assert.ok(await page.locator('.scan-signs').count()>500);
  const beat=await page.evaluate(()=>window.scanKaraoke.cues.find(c=>c.kind==='syllable'&&c.start>4).start+.1);
  await page.locator('[data-note=seek]').evaluate((el,b)=>{el.value=b;el.dispatchEvent(new Event('input'));},beat);
  await page.waitForFunction(()=>document.querySelector('.is-singing .scan-signs'));
  await page.getByRole('button',{name:'Spel frå vers 2',exact:true}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.scanPlayer.playing),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.join(tmpdir(),'folkedanspedia-syng-mobile.png'),fullPage:true});
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const violations=await page.evaluate(async()=> (await axe.run()).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id));
  assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);
  console.log('OK: søk, kjeldebyte, mobil, 28 vers, skandering, avspelingsstart/pause og tilgjenge.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
