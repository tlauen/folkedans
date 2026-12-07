// Lokale, syntetiske røyster; ingen innsendingar til produksjon.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),axe=require('axe-core');
const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});try{
 const page=await browser.newPage();let links=[],rating=null,fail=false,requests=0;
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/api/source-links/vote'){
   requests++;const input=route.request().postDataJSON();assert.equal(input.revision,1);
   if(fail){fail=false;return route.fulfill({status:503,json:{error:'Syntetisk nettverksfeil – prøv igjen.'}});}
   rating=input.rating;links[0]={...links[0],up:rating==='yes'?1:0,down:rating==='no'?1:0};return route.fulfill({json:{id:input.id,revision:1,rating,up:links[0].up,down:links[0].down}});
  }
  if(url.pathname==='/api/source-links')return route.fulfill({json:{bin:'0633',links}});
  if(url.hostname!=='local.test')return route.fulfill({json:{enabled:false,recordings:[],ballads:[]}});
  let file=path.join(root,url.pathname);if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});
 });
 const base='https://local.test/ballade/liti_kjersti_og_bergekongen/oppskrift6/';
 for(const width of [1280,390]){
  links=[{id:'synthetic-link',revision:1,provider:'SAMLA',scope:'page',url:'https://samla.no/viewer/image/test/218/',note:'Syntetisk testmerknad.',reviewed:false,up:0,down:0}];
  await page.setViewportSize({width,height:1000});await page.goto(base);
  await page.getByText('Ikkje sjekka av eit menneske',{exact:true}).waitFor();
  assert.deepEqual(await page.locator('.ballade-avslutning h2').allTextContents(),['Merknader til oppskrifta','Kjelde og handskrift','Utforsk vidare','Bidra med kunnskapen din']);assert.equal(await page.locator('.ballade-oppskrift tr').count(),35);assert.equal(await page.locator('.ballade-verktoy').count(),0);
  await page.locator('.kjelde-roysting').scrollIntoViewIfNeeded();assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await page.addScriptTag({content:axe.source});const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(violations,[]);
  await page.screenshot({path:'/tmp/kjelde-royster-'+width+'.png'});
 }
 const yes=page.getByRole('button',{name:'👍 Ja',exact:true}),no=page.getByRole('button',{name:'👎 Nei',exact:true});
 fail=true;await yes.click();await page.getByRole('status').filter({hasText:'Syntetisk nettverksfeil'}).waitFor();assert(await yes.isEnabled());await yes.click();await page.getByText('Ja: 1 · Nei: 0',{exact:true}).waitFor();assert.equal(await yes.getAttribute('aria-pressed'),'true');
 await yes.click();await page.getByRole('status').filter({hasText:'Røysta er lagra.'}).waitFor();assert.equal(await page.locator('.kjelde-roystetal').textContent(),'Ja: 1 · Nei: 0');
 await no.click();await page.getByText('Ja: 0 · Nei: 1',{exact:true}).waitFor();await page.reload();await no.waitFor();assert.equal(await no.getAttribute('aria-pressed'),'true');
 links[0].reviewed=true;await page.reload();await page.getByText('Sjekka av redaksjonen',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Fullskjermlesing',exact:true}).click();await page.locator('dialog[open]').waitFor();assert.equal(await page.locator('dialog .ballade-merknader').count(),1);await page.keyboard.press('Escape');
 links=[];await page.reload();await page.waitForLoadState('networkidle');assert.equal(await page.locator('.ballade-kjeldelenkjer a').count(),0);
 assert(requests>=4);console.log('OK: merking, mobil, WCAG, ja/nei-tal, omval, nettverksretry, hugsa røyst og skjult avvist lenkje.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
