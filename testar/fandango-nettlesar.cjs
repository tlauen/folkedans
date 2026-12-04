const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const timeout=setTimeout(()=>{console.error('Nettlesartesten tok for lang tid');process.exit(1)},60000);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.FOLKEDANS_BROWSER});
 try {
 console.log('Nettlesar starta');
 const page=await browser.newPage({viewport:{width:1400,height:1000}});
 await page.route('http://localhost/**',async route=>{
  const pathname=new URL(route.request().url()).pathname;
  if(pathname==='/') return route.fulfill({contentType:'text/html',body:'<div id="score" style="width:100%"></div><script>window.danseMelodiar={root:new URL(location.href),groups:[]}</script><script src="/skript/notar.js"></script><script src="/skript/notespelar.js"></script>'});
  const file=path.join(__dirname,'..',pathname);
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});
 });
 console.log('Opnar lokal testsida');
 await page.goto('http://localhost/');
 console.log('Teiknar notar');
 const xml=fs.readFileSync(path.join(__dirname,'../melodi/data/fandango-austlandet.musicxml'),'utf8');
 const result=await page.evaluate(async xml=>{
  const lib=window.folkedansNotar, parsed=lib.readMusicXml(xml,100,1);
  const host=document.querySelector('#score');
  const score=await lib.createScore(host,parsed.xml,new URL(location.href));
  const positions=[];
  for(const m of parsed.song.measures){
   score.paint(m.start+.2);
   const highlighted=host.querySelector('[data-current-note]');
   const marker=host.querySelector('.note-position-marker'), box=marker.getBoundingClientRect(), note=highlighted.getBoundingClientRect();
   if(marker.hidden || box.width<24 || box.height<48 || box.left>note.left || box.right<note.right)throw Error('Markøren omkransar ikkje gjeldande note');
   positions.push({source:m.source_measure,beat:Number(host.dataset.beat),expected:m.start,highlighted:!!highlighted,y:highlighted?.getBoundingClientRect().y});
  }
  return {positions,changes:parsed.song.tempo_changes,systems:host.querySelectorAll('svg').length};
 },xml);
 await page.screenshot({path:'/private/tmp/fandango-retta.png',fullPage:true});
 for(const p of result.positions){assert(p.highlighted,JSON.stringify(p));assert(Math.abs(p.beat-p.expected)<.3,JSON.stringify(p));}
 assert.equal(new Set(result.positions.map(p=>Math.round(p.y/30))).size>=5,true);
 assert.equal(result.changes[0].quarter_tempo,168);
 await page.screenshot({path:'/private/tmp/fandango-retta.png',fullPage:true});
 await page.setViewportSize({width:390,height:900});
 await page.waitForTimeout(300);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390),'Mobilvisinga skal ikkje rulle vassrett');
 await page.screenshot({path:'/private/tmp/fandango-retta-mobil.png',fullPage:true});
 console.log('Kontrollerte markør i alle',result.positions.length,'avspelte taktar og temposkiftet.');
 } finally {await browser.close();clearTimeout(timeout);}
})().catch(e=>{console.error(e);process.exitCode=1});
