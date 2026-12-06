/* Verify every comparison window in the published scansion catalogue. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {tmpdir}=require('node:os');
(async()=>{
 const root=path.resolve(__dirname,'..');
 async function findData(directory){
  const found=[];
  for(const entry of await fs.readdir(directory,{withFileTypes:true})){
   const file=path.join(directory,entry.name);
   if(entry.isDirectory())found.push(...await findData(file));
   else if(entry.name==='vers.json')found.push(file);
  }
  return found;
 }
 const files=(await findData(path.join(root,'melodi'))).filter(f=>f.includes(path.sep+'heile-songen'+path.sep));
 const server=http.createServer(async(req,res)=>{
  try{
   let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
   if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
   const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.mp3':'audio/mpeg','.musicxml':'application/xml'};
   res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'}).end(await fs.readFile(file));
  }catch{res.writeHead(404).end();}
 });
 if(!process.env.FOLKEDANS_BASE_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.FOLKEDANS_BASE_URL||`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});
 let verses=0,windows=0;
 try{
  for(const file of files){
   const route='/'+path.relative(root,path.dirname(file)).split(path.sep).join('/')+'/';
   const page=await browser.newPage({viewport:{width:1280,height:1000}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/api/melodies/**',r=>r.fulfill({json:{tempo:80,beat_unit:1.5}}));
   await page.goto(base+route);
   await page.waitForFunction(()=>document.querySelector('#scan-player')?.dataset.ready==='true');
   const data=await page.evaluate(()=>window.scanKaraoke.verses);
   assert.ok(data.every(v=>v.source_crops?.length),route+' per-verse metadata');
   await page.locator('.scan-source').evaluateAll(nodes=>nodes.forEach(n=>n.open=true));
   await page.locator('.scan-source-crop img').evaluateAll(async images=>{
    for(const im of images)im.loading='eager';
    await Promise.all(images.map(im=>im.decode()));
   });
   for(const width of [1280,390]){
    await page.setViewportSize({width,height:1000});
    const failures=await page.evaluate(()=>{
     const errors=[];
     for(const verse of window.scanKaraoke.verses){
      const frames=[...document.querySelectorAll(`#vers-${verse.number} .scan-source-crop`)];
      if(frames.length!==verse.source_crops.length){errors.push(verse.number+': missing crops');continue;}
      frames.forEach((frame,i)=>{
       const p=verse.source_crops[i],im=frame.querySelector('img');
       const [w,h]=p.size,[l,t,r,b]=p.crop;
       const box=frame.getBoundingClientRect(),image=im.getBoundingClientRect(),scale=box.width/(r-l);
       if(im.naturalWidth!==w||im.naturalHeight!==h)errors.push(verse.number+': original dimensions');
       if(Math.abs(box.height-box.width*(b-t)/(r-l))>1)errors.push(verse.number+': aspect ratio');
       if(Math.abs(image.left-box.left+l*scale)>1||Math.abs(image.top-box.top+t*scale)>1)errors.push(verse.number+': crop offset');
       if(box.width<=0||box.right>innerWidth+1)errors.push(verse.number+': viewport');
      });
     }
     if(document.documentElement.scrollWidth>innerWidth)errors.push('horizontal overflow');
     return errors;
    });
    assert.deepEqual(failures,[],route+' width '+width);
   }
   if(route.includes('terningspelet'))assert.equal(await page.locator('#vers-18 .scan-source-crop').count(),2);
   if(route.includes('tre-sma-moyar'))assert.match(await page.locator('#vers-7 .scan-source').innerText(),/ikkje ut vers 7–11/);
   if(route.includes('roland-og-magnus-kongjen')){
    await page.locator('#vers-1 .scan-source').screenshot({path:path.join(tmpdir(),'skanderingsutsnitt-roland-mobil.png')});
    await page.setViewportSize({width:1280,height:1000});
    await page.locator('#vers-28 .scan-source').screenshot({path:path.join(tmpdir(),'skanderingsutsnitt-roland-siste.png')});
   }
   assert.deepEqual(errors,[],route);
   verses+=data.length;windows+=data.reduce((sum,v)=>sum+v.source_crops.length,0);
   console.log(`OK ${route} · ${data.length} vers · stor skjerm og mobil`);
   await page.close();
  }
  console.log(`OK: ${files.length} variantar, ${verses} versvisingar, ${windows} kjeldeutsnitt.`);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
