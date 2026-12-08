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
   const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.mp3':'audio/mpeg','.musicxml':'application/xml'};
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
  await page.locator('.dance-card img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
  const categories=['Songdans','Songleik','Turdans','Runddans','Bygdedans','1900-talsdans'];
  for(const card of await page.locator('.dance-card').all()){
   const title=(await card.locator('h3').innerText()).trim();
   const type=(await card.locator('.card-type').innerText()).trim();
   assert.ok(categories.includes(type));
   assert.equal((await card.innerText()).replace(/\s+/g,' ').trim().split(' ').length,(title+' '+type).split(' ').length);
  }
  for(const width of [1280,390,320]){
   await page.setViewportSize({width,height:1000});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const layout=await page.locator('.dance-card').evaluateAll(cards=>cards.map(card=>({top:card.getBoundingClientRect().top,height:card.getBoundingClientRect().height})));
   for(const row of new Set(layout.map(card=>Math.round(card.top)))){
    const heights=layout.filter(card=>Math.round(card.top)===row).map(card=>card.height);
    assert.ok(Math.max(...heights)-Math.min(...heights)<1);
   }
   const centred=await page.locator('.card-type-overlay').evaluateAll(labels=>labels.every(label=>{
    const a=label.getBoundingClientRect(),b=label.parentElement.getBoundingClientRect();return Math.abs(a.left+a.width/2-b.left-b.width/2)<1&&Math.abs(a.top+a.height/2-b.top-b.height/2)<1;
   }));assert.ok(centred);
   if(width!==320)await page.screenshot({path:path.join(tmpdir(),`folkedanspedia-kort-${width}.png`),fullPage:true});
  }
  await page.setViewportSize({width:1280,height:1000});
  await page.getByRole('searchbox').fill('Roland og Magnus kongen');
  assert.equal(await page.locator('.dance-card:visible').count(),1);
  await page.locator('.dance-card:visible').click();
  await page.locator('a[href="syng-med/"]').waitFor();
  const positions=await page.evaluate(()=>['#film','#laer-dansen','#tekst'].map(id=>document.querySelector(id).getBoundingClientRect().top));
  assert.ok(positions[0]<positions[1]&&positions[1]<positions[2]);
  await page.locator('.player-box .media-soundcloud').waitFor();
  assert.equal(await page.locator('.player-box .media-soundcloud').count(),1);
  await page.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Syntetisk filmspelar</title><p>Film</p>'}));
  await page.locator('#film').screenshot({path:path.join(tmpdir(),'folkedanspedia-film-papir.png')});
  await page.locator('.film-start').click();
  const iframe=page.locator('.film-player iframe');
  await iframe.waitFor();
  assert.match(await iframe.getAttribute('src'),/youtube-nocookie\.com\/embed\/P_bMhW-GQAs/);
  assert.equal(await iframe.getAttribute('referrerpolicy'),'strict-origin-when-cross-origin');
  await page.getByRole('navigation',{name:'Vel innhald',exact:true}).getByRole('link',{name:'Utforsk kjeldene',exact:true}).click();
  await page.locator('#source').selectOption('nd');
  assert.equal(await page.locator('a[href="syng-med/"]:visible').count(),0);
  assert.equal(await page.locator('a[href="syng-med/"]:visible').count(),0);
  assert.match(await page.locator('#source-versions').innerText(),/Dvergefienden/i);
  assert.doesNotMatch(await page.locator('#source-versions').innerText(),/jallar/);
  assert.equal(await page.locator('#balladearkivet').isVisible(),true);
  await page.getByRole('navigation',{name:'Vel innhald',exact:true}).getByRole('link',{name:'Lær dansen',exact:true}).click();
  assert.match(await page.locator('#tekst').innerText(),/Seks mine jallar/);
  assert.equal(await page.locator('a[href="syng-med/"]:visible').count(),1);
  await page.getByRole('navigation',{name:'Vel innhald',exact:true}).getByRole('link',{name:'Utforsk kjeldene',exact:true}).click();
  await page.locator('#source').selectOption('nfs');
  assert.equal(await page.locator('a[href="syng-med/"]:visible').count(),0);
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
  await page.getByRole('navigation',{name:'Vel innhald',exact:true}).getByRole('link',{name:'Lær dansen',exact:true}).click();
  assert.equal(await page.locator('a[href="syng-med/"]:visible').count(),1);
  const glossary=page.locator('#ord [data-source="nfs"]');
  assert.equal(await glossary.locator('dl').count(),1);
  await glossary.locator('summary').click();
  const words=await glossary.locator('dt').allTextContents();
  assert.equal(words.length,46);
  assert.equal(new Set(words.map(word=>word.trim())).size,46);
  assert.equal(await page.locator('.media-youtube img').count(),1);
  assert.equal(await page.locator('.media-soundcloud img').count(),1);
  await page.locator('.media-link img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
  await page.locator('#tekst').screenshot({path:path.join(tmpdir(),'folkedanspedia-tekst-papir.png')});
  await page.locator('#ord').screenshot({path:path.join(tmpdir(),'folkedanspedia-ord-kompakt.png')});
  await page.locator('.player-box:visible').screenshot({path:path.join(tmpdir(),'folkedanspedia-media.png')});
  await page.screenshot({path:path.join(tmpdir(),'folkedanspedia-roland-desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.join(tmpdir(),'folkedanspedia-roland-mobile.png'),fullPage:true});
  await page.goto(base+'/folkedanspedia/roland-og-magnus-kongjen/syng-med/');
  await page.getByRole('button',{name:'Heile songen og skandering',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#scan-player')?.dataset.ready==='true');
  assert.equal(await page.locator('.scan-verse').count(),28);
  await page.locator('#vers-1 .scan-source summary').click();
  assert.ok(await page.locator('#vers-1 .scan-source-crop').evaluate(el=>el.getBoundingClientRect().width<=520));
  assert.doesNotMatch(await page.locator('#scan-verses').innerText(),/Røn/);
  assert.match(await page.locator('#scan-verses').innerText(),/Ron/);
  assert.ok(await page.locator('.scan-signs').count()>500);
  const beat=await page.evaluate(()=>window.scanKaraoke.cues.find(c=>c.kind==='syllable'&&c.start>4).start+.1);
  await page.locator('#scan-player [data-note=seek]').evaluate((el,b)=>{el.value=b;el.dispatchEvent(new Event('input'));},beat);
  await page.waitForFunction(()=>document.querySelector('.is-singing .scan-signs'));
  await page.getByRole('button',{name:'Spel frå vers 2',exact:true}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.scanPlayer.playing),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.join(tmpdir(),'folkedanspedia-syng-mobile.png'),fullPage:true});
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const violations=await page.evaluate(async()=> (await axe.run()).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id));
  assert.deepEqual(violations,[]);

  // Learning must not expose book/archival content, including in the accessibility tree.
  for(const slug of ['seksmannsril-fra-asker','stigelin','roland-og-magnus-kongjen']){
   const url=base+'/folkedanspedia/'+slug+'/';
   await page.goto(url);
   const navigation=page.getByRole('navigation',{name:'Vel innhald',exact:true});
   assert.equal(await page.locator('[data-dance-view]:visible').count(),1);
   assert.equal(await page.locator('#laer-dansen').isVisible(),true);
   assert.equal(await page.locator('#dansen').isVisible(),false);
   assert.equal(await page.locator('#kjelder').isVisible(),false);
   await navigation.getByRole('link',{name:'Gå i djupna',exact:true}).click();
   assert.equal(await page.locator('#dansen').isVisible(),true);
   assert.equal(await page.locator('#laer-dansen').isVisible(),false);
   assert.equal(await page.locator('#kjelder').isVisible(),false);
   await navigation.getByRole('link',{name:'Utforsk kjeldene',exact:true}).click();
   assert.equal(await page.locator('#kjelder').isVisible(),true);
   assert.equal(await page.locator('#dansen').isVisible(),false);
   // A source link can reveal the original instruction in the other view.
   await page.locator('#utforsk-kjeldene a[href="#dansen"]').click();
   await page.waitForFunction(()=>!document.getElementById('gaa-i-djupna').hidden);
   await page.goBack();
   await page.waitForFunction(()=>!document.getElementById('utforsk-kjeldene').hidden);
   await page.goForward();
   await page.waitForFunction(()=>!document.getElementById('gaa-i-djupna').hidden);
   await page.goto(url+'#kjelder');
   assert.equal(await page.locator('#kjelder').isVisible(),true);
   await page.reload();
   assert.equal(await page.locator('#kjelder').isVisible(),true);
   for(const width of [1280,390,320]){
    await page.setViewportSize({width,height:900});
    for(const label of ['Lær dansen','Gå i djupna','Utforsk kjeldene']){
     await navigation.getByRole('link',{name:label,exact:true}).click();
     assert.equal(await page.locator('[data-dance-view]:visible').count(),1);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${slug}, ${width}, ${label}`);
     await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
     assert.deepEqual(await page.evaluate(async()=> (await axe.run()).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id)),[]);
    }
    await navigation.getByRole('link',{name:'Lær dansen',exact:true}).click();
    await page.screenshot({path:path.join(tmpdir(),`folkedanspedia-${slug}-laer-${width}.png`),fullPage:true});
   }
   // Navigation links retain native keyboard activation.
   await navigation.getByRole('link',{name:'Gå i djupna',exact:true}).focus();
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>!document.getElementById('gaa-i-djupna').hidden);
  }
  await page.route('https://player.vimeo.com/video/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Syntetisk filmspelar</title><p>Film</p>'}));
  await page.goto(base+'/folkedanspedia/seksmannsril-fra-asker/');
  assert.equal(await page.locator('#fleire-filmar').isVisible(),false);
  await page.locator('#film .film-start').click();
  await page.locator('#film iframe').waitFor();
  await page.getByRole('link',{name:'Sjå fleire filmar (3)',exact:true}).click();
  await page.waitForFunction(()=>!document.getElementById('gaa-i-djupna').hidden);
  const alternatives=[['bul-oslo','N0e2gCIk0f8'],['springarn','4dOkShO0Ob4'],['froy','fYugakpToBo']];
  for(const [slug,id] of alternatives){
   const detail=page.locator('#film-'+slug);
   await detail.locator('summary').click();
   assert.equal(await page.locator('.film-alternatives details[open]').count(),1);
   await detail.locator('.film-start').click();
   await detail.locator('iframe').waitFor();
   assert.match(await detail.locator('iframe').getAttribute('src'),new RegExp('/embed/'+id+'\\?'));
   assert.equal(await page.locator('.film-player iframe').count(),1,'Berre den sist starta filmen skal spele.');
  }
  await page.locator('#film-froy a[href="#film-kjelde-froy"]').click();
  await page.waitForFunction(()=>!document.getElementById('utforsk-kjeldene').hidden);
  assert.equal(await page.locator('.film-player iframe').count(),0,'Ingen skjult film skal halde fram med lyd.');
  await page.goto(base+'/folkedanspedia/seksmannsril-fra-asker/#film-springarn');
  await page.waitForFunction(()=>document.getElementById('film-springarn').open);
  for(const width of [1280,390,320]){
   await page.setViewportSize({width,height:900});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.screenshot({path:path.join(tmpdir(),`folkedanspedia-fleire-filmar-${width}.png`),fullPage:true});
  }
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  assert.deepEqual(await page.evaluate(async()=> (await axe.run()).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id)),[]);
  await page.locator('#film-springarn .film-start').click();
  await page.locator('#film-springarn iframe').waitFor();
  await page.locator('#film-springarn summary').click();
  await page.waitForFunction(()=>document.querySelectorAll('.film-player iframe').length===0);
  await page.getByRole('navigation',{name:'Vel innhald',exact:true}).getByRole('link',{name:'Lær dansen',exact:true}).click();
  assert.equal(await page.locator('#film .film-start').getAttribute('href'),'https://vimeo.com/244389163');
  await page.goto(base+'/folkedanspedia/stigelin/syng-med/#heile-songen');
  await page.waitForFunction(()=>document.querySelector('#scan-player')?.dataset.ready==='true');
  assert.equal(await page.locator('.scan-verse').count(),8);
  await page.getByRole('button',{name:'Spel frå vers 2',exact:true}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.scanPlayer.playing),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  // With scripting disabled, all source material is still readable.
  const noScript=await browser.newContext({javaScriptEnabled:false});
  const plain=await noScript.newPage();
  await plain.goto(base+'/folkedanspedia/stigelin/');
  assert.equal(await plain.locator('[data-dance-view]:visible').count(),3);
  await noScript.close();
  assert.deepEqual(errors,[]);
  console.log('OK: tre inngangar, kjelder, fire rilfilmar, stopp av skjult film, bokmerke, mobil, 28/8 vers, skandering og tilgjenge.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
