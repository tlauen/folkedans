const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),axe=require('axe-core');
const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});try{
 const context=await browser.newContext();await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname!=='local.test')return route.fulfill({body:'',contentType:u.pathname.endsWith('.js')?'application/javascript':'text/css'});let file=path.join(root,u.pathname);if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});});
 const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const width of [1280,390,320]){
  await p.setViewportSize({width,height:950});await p.goto('https://local.test/ballade/liti_kjersti_og_bergekongen/oppskrift6/');
  const opener=p.getByRole('link',{name:'Endringslogg',exact:true});await opener.click();const dialog=p.getByRole('dialog',{name:'Endringslogg',exact:true});await dialog.waitFor();
  assert.equal(await dialog.getByRole('tab',{name:'Balladearkivet',exact:true}).getAttribute('aria-selected'),'true');
  assert(await dialog.getByRole('heading',{name:'Frå avskrift til handskrift',exact:true}).isVisible());
  await dialog.getByRole('tab',{name:'Folkedans.net',exact:true}).click();assert(await dialog.getByRole('heading',{name:'Første nettstadutgåve',exact:true}).isVisible());
  await dialog.getByRole('tab',{name:'Folkedans.net',exact:true}).press('ArrowRight');assert.equal(await dialog.getByRole('tab',{name:'Balladearkivet',exact:true}).getAttribute('aria-selected'),'true');
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));assert(await dialog.evaluate(n=>n.scrollWidth<=n.clientWidth));
  await p.addScriptTag({content:axe.source});const violations=await p.evaluate(async()=>(await axe.run(document.querySelector('dialog'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(violations,[]);
  await p.screenshot({path:'/tmp/endringslogg-'+width+'.png'});await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await opener.evaluate(n=>document.activeElement===n),true);
  await p.goto('https://local.test/endringslogg/#balladearkivet');assert.equal(await p.getByRole('tab',{name:'Balladearkivet',exact:true}).getAttribute('aria-selected'),'true');await p.getByRole('tab',{name:'Folkedans.net',exact:true}).click();assert.equal(new URL(p.url()).hash,'#folkedans');
 }
 const plain=await browser.newContext({javaScriptEnabled:false});await plain.route('**/*',route=>{const u=new URL(route.request().url());let f=path.join(root,u.pathname);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return u.hostname==='local.test'&&fs.existsSync(f)?route.fulfill({path:f}):route.fulfill({body:''});});const nojs=await plain.newPage();await nojs.goto('https://local.test/endringslogg/');assert(await nojs.getByRole('heading',{name:'Folkedans.net',exact:true}).isVisible());assert(await nojs.getByRole('heading',{name:'Balladearkivet',exact:true}).isVisible());assert.equal(await nojs.locator('.logg-oppforing').count(),24);assert.deepEqual(errors,[]);console.log('OK: modal, begge faner, datoar, tastatur, fokusretur, mobil, WCAG og eiga side utan JavaScript.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
