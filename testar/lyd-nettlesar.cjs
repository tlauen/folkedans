// Syntetisk offentleg lydteneste: testar av-brytaren utan produksjonsendringar.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const root=path.resolve(__dirname,'..');
const ballads=[{title:'Signelita',tsb:'D294',url:'/ballade/signelita/',audio_only:true}];
const recording=(id,tsb,title)=>({id,tsb,source_tsb:tsb,title,singer:'Syntetisk kvedar',place:'Teststad',file_url:'https://audio.invalid/test.mp3',source_page:'https://example.org/',source_url:'https://example.org/original.mp3',ballad_url:'',record_url:'',reviewed:false,note:''});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});try{
 let enabled=false;const recordings=[recording('one','D294','Signelita'),{...recording('two','D294','Signelita'),singer:'Åse Døme',place:'Bø i Telemark'},recording('three','A039','Beiarblakken')];const audioRequests=[];
 const context=await browser.newContext({viewport:{width:390,height:844}});await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.pathname==='/api/audio')return route.fulfill({json:enabled?{enabled,recordings,ballads}:{enabled:false,recordings:[],ballads:[]},headers:{'Access-Control-Allow-Origin':'*'}});if(u.hostname==='audio.invalid'){audioRequests.push(u.pathname);return route.abort();}if(u.hostname!=='local.test')return route.fulfill({body:'',contentType:'text/css'});let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep))return route.abort();if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});});
 const p=await context.newPage();
 await p.goto('https://local.test/ballade/');await p.evaluate(()=>window.balladeAudio.ready);
 assert.equal(await p.locator('[data-lyd-framside]').isVisible(),false);
 enabled=true;await p.evaluate(()=>window.balladeAudio.refresh());assert(await p.locator('[data-lyd-framside]').isVisible());
 enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());assert.equal(await p.locator('[data-lyd-framside]').isVisible(),false);
 await p.goto('https://local.test/ballade/signelita/');await p.evaluate(()=>window.balladeAudio.ready);assert.equal(await p.locator('audio').count(),0);assert.ok(await p.getByRole('heading',{name:'Lydtillegget er ikkje tilgjengeleg',exact:true}).isVisible());
 enabled=true;await p.evaluate(()=>window.balladeAudio.refresh());assert.equal(await p.locator('audio').count(),2);assert.equal(audioRequests.length,0,'Lydfiler skal ikkje hentast før avspeling');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());assert.equal(await p.locator('audio').count(),0);assert.equal(await p.locator('.ballade-lydopptak:visible').count(),0);
 enabled=true;await p.goto('https://local.test/ballade/?q=Signelita');await p.getByRole('link',{name:'Signelita – berre lydopptak'}).waitFor();enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());await p.waitForFunction(()=>!document.querySelector('#sok-resultat')?.textContent.includes('Signelita – berre lydopptak'));assert.equal(await p.getByRole('link',{name:'Signelita – berre lydopptak'}).count(),0);
 enabled=true;await p.goto('https://local.test/ballade/?q=&kjelde='+encodeURIComponent('Folkemusikkarkivet i Telemark'));
 await p.getByRole('link',{name:'Signelita – berre lydopptak'}).waitFor();
 enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());
 await p.getByText('Ingen treff. Prøv færre ord eller fjern eit filter.',{exact:true}).waitFor();
 assert.equal(await p.locator('#sok-kjelde').inputValue(),'Folkemusikkarkivet i Telemark','Eit valt kjeldefilter skal ikkje bli fjerna når lyd er av');
 enabled=true;await p.goto('https://local.test/ballade/lydopptak/');await p.evaluate(()=>window.balladeAudio.ready);
 assert.equal(await p.locator('.lyd-gruppe').count(),2);assert.equal(await p.locator('#lyd-D294 audio').count(),2);
 assert.equal(await p.locator('#lyd-A039 h3 a').getAttribute('href'),'/ballade/beiarblakken/');
 const filter=p.getByRole('searchbox',{name:'Filtrer lydopptak',exact:true});
 await filter.waitFor();
 assert.equal(await p.locator('#lyd-filter-status').textContent(),'3 av 3 lydopptak');
 for(const width of [1440,390]){
  await p.setViewportSize({width,height:900});
  for(const [query,count,group] of [['signelita',2,'D294'],['ase',1,'D294'],['bo telemark',1,'D294'],['A39',1,'A039'],['TSB A 039',1,'A039']]){
   await filter.fill(query);
   assert.equal(await p.locator('[data-lyd-sok]:visible').count(),count,query);
   assert.equal(await p.locator('.lyd-gruppe:visible').count(),1,query);
   assert(await p.locator('#lyd-'+group).isVisible());
  }
  await filter.fill('ingen-opptak-med-dette-namnet');
  assert.equal(await p.locator('.lyd-gruppe:visible').count(),0);
  assert((await p.locator('#lyd-filter-status').textContent()).includes('Ingen treff'));
  assert.equal(await filter.isVisible(),true);
  await filter.fill('');
  assert.equal(await p.locator('[data-lyd-sok]:visible').count(),3);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await p.addScriptTag({content:require('axe-core').source});
  const violations=await p.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
  assert.deepEqual(violations,[],width+' px lydfilter');
 }
 await p.evaluate(()=>{window.filterPaused=0;document.querySelectorAll('#lyd-D294 audio').forEach(a=>{a.pause=()=>{window.filterPaused++}})});
 await filter.fill('a39');assert.equal(await p.evaluate(()=>window.filterPaused),2,'Skjult lyd skal stanse');
 await filter.fill('bo telemark');await filter.focus();
 recordings.push(recording('four','A039','Beiarblakken'));
 await p.evaluate(()=>window.balladeAudio.refresh());
 assert.equal(await filter.inputValue(),'bo telemark');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'lyd-filter');
 assert.equal(await p.locator('[data-lyd-sok]:visible').count(),1);
 assert.equal(await p.locator('#lyd-filter-status').textContent(),'1 av 4 lydopptak');
 recordings.pop();await p.evaluate(()=>window.balladeAudio.refresh());
 enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());
 assert.equal(await filter.isVisible(),false);
 assert.equal(await p.locator('#lyd-filter-status').textContent(),'');
 enabled=true;await p.evaluate(()=>window.balladeAudio.refresh());
 assert.equal(await filter.inputValue(),'bo telemark');
 assert.equal(await p.locator('[data-lyd-sok]:visible').count(),1);
 await filter.fill('');assert.equal(audioRequests.length,0,'Filtrering skal ikkje laste lydfiler');

 enabled=true;await p.goto('https://local.test/ballade/alfabetisk/');await p.getByRole('link',{name:'Signelita · TSB D294 · berre lydopptak'}).waitFor();await p.locator('[data-lyd-icon="A039"]').first().waitFor();
 assert.equal(await p.locator('[data-lyd-icon="A039"]').first().getAttribute('href'),'/ballade/beiarblakken/#lydopptak');
 enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());assert.equal(await p.locator('[data-lyd-extra]').count(),0);assert.equal(await p.locator('[data-lyd-icon]').count(),0);
 for(const route of ['tsb','gruppe/naturmytiske']){enabled=true;await p.goto('https://local.test/ballade/'+route+'/');await p.locator('[data-lyd-icon="A039"]').first().waitFor();
  await p.locator('#ballade-lesar a[href="/ballade/beiarblakken/"]').first().click();
  await p.waitForURL('https://local.test/ballade/beiarblakken/');await p.locator('audio').waitFor();
 }
 await p.goto('https://local.test/ballade/register/lister/tsb_titler/variantar_a039/');
 await p.waitForURL('https://local.test/ballade/beiarblakken/');await p.locator('audio').waitFor();

 enabled=true;await p.goto('https://local.test/ballade/beiarblakken/oppskrift25/');await p.evaluate(()=>window.balladeAudio.ready);assert.equal(await p.locator('audio').count(),0);await p.goto('https://local.test/ballade/beiarblakken/');await p.locator('audio').waitFor();
 assert.equal(await p.locator('#ballade-lesar [data-lyd-icon]').count(),0,'Ingen lydikon ved oppskriftslenkjene');
 assert.equal(await p.locator('.lyd-gruppe').first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(240, 245, 238)');
 for(const selector of ['article.kort','.ballade-lydopptak','.lyd-liste > li'])assert.equal(await p.locator(selector).first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgba(0, 0, 0, 0)','Rein leseflate: '+selector);
 for(const selector of ['article.kort','.ballade-lydopptak'])assert.equal(await p.locator(selector).first().evaluate(n=>getComputedStyle(n).borderTopWidth),'0px','Ingen kortramme: '+selector);
 await p.goto('https://local.test/ballade/beiarblakken/oppskrift25/');await p.evaluate(()=>window.balladeAudio.ready);const text=await p.locator('.ballade-oppskrift').textContent();enabled=false;await p.evaluate(()=>window.balladeAudio.refresh());assert.equal(await p.locator('audio').count(),0);assert.equal(await p.locator('.ballade-oppskrift').textContent(),text);await context.close();console.log('Lyd: av/på, Signelita, søk, register, uendra originaltekst og ingen førehandsnedlasting – OK.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
