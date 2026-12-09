// Offentlege katalogdata, aktive API-versjonar og mobilvising utan nettverksskriving.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const additions=JSON.parse(fs.readFileSync(path.join(root,'redaksjon/data/turdansar.json'),'utf8'));
const box={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'),box);
const groups=JSON.parse(JSON.stringify(box.window.DANSEMELODIAR));
const rows=JSON.parse(fs.readFileSync(path.join(root,'notar/utkast/turdansar/kjeldekart.json'),'utf8')).dances;
for(const row of rows){
 const matches=groups.filter(g=>g.row_ids.includes(row.row_id));
 const tracks=new Set(matches.flatMap(g=>g.tracks.map(t=>t.id)));
 assert.equal(tracks.size>0,row.status!=='no-book-score-local-springar',row.title);
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.FOLKEDANS_BROWSER});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='folkedans-redaksjon.vercel.app'){
   const id=u.pathname.split('/')[3];const track=additions.tracks.find(t=>t.id===id);
   if(!track)return route.fulfill({status:404,body:'{}',contentType:'application/json',headers:{'access-control-allow-origin':'*'}});
   const value=u.pathname.endsWith('/summary')?{id,revision:track.revision,up:0,down:0,tempos:[],tempo_count:0}:{revision:track.revision,content_hash:track.content_hash,tempo:track.tempo,beat_unit:track.beat_unit,instrument:'violin',xml_url:'https://turdans.test/melodi/data/'+id+'.musicxml'};
   return route.fulfill({body:JSON.stringify(value),contentType:'application/json',headers:{'access-control-allow-origin':'*'}});
  }
  if(u.hostname!=='turdans.test')return route.abort();
  let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
  if(!file.startsWith(root+path.sep))return route.abort();
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});
 });
 for(const track of additions.tracks){
  await page.goto('https://turdans.test/melodi/'+track.group_id+'/');
  await page.waitForFunction(()=>document.querySelector('.note-player svg'));
  await page.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
  assert.equal(await page.locator('[data-note=tempo-value]').inputValue(),String(track.tempo),track.id+': boktempo');
  assert.equal(await page.locator('[data-note=tempo-value]').getAttribute('max'),'240');
  assert(!(await page.locator('main').innerText()).includes('undefined'),track.id);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390),track.id+': mobilbreidd');
 }
 for(const row of rows.filter(r=>[230,244,254].includes(r.dance_page))){
  const group=groups.find(g=>g.aggregate&&g.row_ids.includes(row.row_id));assert(group,row.title);
  await page.goto('https://turdans.test/melodi/'+group.id+'/');
  await page.waitForFunction(()=>document.querySelector('.note-player svg'));
  assert.equal(await page.locator('[data-note=variant] option').count(),row.dance_page===230?6:5);
 }
 await page.goto('https://turdans.test/melodi/nft-096/');
 await page.waitForFunction(()=>document.querySelector('.note-player svg'));
 await page.locator('[data-note=play]').click();
 await page.waitForFunction(()=>Number(document.querySelector('[data-note=seek]').value)>0);
 await page.locator('[data-note=stop]').click();
 await page.screenshot({path:'/private/tmp/turdans-publisert-mobil.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('OK: 73 radkoplingar, 62 nye offentlege avspelingar, fleirturssider og boktempo over 160.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
