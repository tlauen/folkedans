// Avgrensa, reproduserbar UU-kontroll. Er ikkje ei WCAG-samsvarserklæring.
const {chromium} = require('playwright');
const axe = require('axe-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
async function local(route) {
  const url = new URL(route.request().url());
  if (url.hostname !== 'local.test') return route.fulfill({body:'',contentType:url.pathname.endsWith('.js')?'application/javascript':'text/css'});
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (file !== root && !file.startsWith(root + path.sep)) return route.fulfill({status:404});
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404});
}
async function scan(page, label) {
  await page.addScriptTag({content:axe.source});
  const result = await page.evaluate(async () => axe.run(document, {runOnly:{type:'tag',values:[...new Set(axe.getRules().flatMap(rule=>rule.tags).filter(tag=>/^wcag(?:2|21|22)aa?$/.test(tag)))]}}));
  assert.deepEqual(result.violations.map(v => ({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})), [], label);
  console.log('axe: ' + label + ' – ingen automatiske brot på dei valde reglane.');
}
async function contrast(page) {
  const results = await page.locator('input:visible, select:visible, textarea:visible').evaluateAll(nodes => {
    function rgb(value) {return (value.match(/[\d.]+/g)||[]).slice(0,3).map(Number);}
    function luminance(value) {return rgb(value).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);}
    function ratio(a,b) {const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
    function background(node) {for(let n=node;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c!=='transparent'&&c!=='rgba(0, 0, 0, 0)')return c;}return 'rgb(255, 255, 255)';}
    return nodes.map(node=>({id:node.id,inside:ratio(getComputedStyle(node).borderTopColor,background(node)),outside:ratio(getComputedStyle(node).borderTopColor,background(node.parentElement))}));
  });
  assert(results.length > 0);
  for(const result of results) {assert(result.inside>=3,JSON.stringify(result));assert(result.outside>=3,JSON.stringify(result));}
}
(async () => {
  const browser = await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER ? {executablePath:process.env.FOLKEDANS_BROWSER} : {})});
  try {
    const context = await browser.newContext(); await context.route('**/*',local);
    const page = await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const width of [1440,390]) {
      await page.setViewportSize({width,height:900});
      await page.goto('https://local.test/ballade/?q=havmannen');
      await page.locator('.ballade-resultat a').first().waitFor();
      await page.evaluate(()=>{window.skipTestMarker='same-dokument';});
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.className),'hopp-lenkje');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'hovudinnhald');
      assert.equal(await page.evaluate(()=>window.skipTestMarker),'same-dokument');
      assert.equal(new URL(page.url()).pathname,'/ballade/');
      assert.equal(new URL(page.url()).searchParams.get('q'),'havmannen');
      await page.locator('#ballade-filter summary').click();
      await page.waitForFunction(()=>document.querySelector('#sok-stad').options.length>1);
      await page.locator('#sok-samlar-val').waitFor();
      await contrast(page);await scan(page,width+' px søk og filter');
      await page.locator('#sok-samlar-val').fill('Bugge');
      await scan(page,width+' px ope søkbart nedtrekk');
      await page.locator('#sok-samlar-val').fill('xyz-ingen-val');
      await scan(page,width+' px nedtrekk utan treff');
      await page.locator('#sok-samlar-val').press('Escape');
      await page.goto('https://local.test/ballade/agnete_og_havmannen/oppskrift1/');
      await page.getByRole('button',{name:'Fullskjermlesing',exact:true}).waitFor();
      assert.equal(await page.locator('.ballade-oppskrift').getAttribute('lang'),'');
      assert.equal(await page.locator('.ballade-oppskrift table[role="presentation"]').count(),1);
      await scan(page,width+' px leseside');
      // Ei notelenkje i kjeldeteksten skal halde seg i dialogen, trass <base>.
      await page.evaluate(()=>{
        const a=document.createElement('a');a.textContent='Gå til kjeldemerknad';
        a.href=location.pathname+location.search+'#sluttnote';
        document.querySelector('.ballade-oppskrift').prepend(a);
      });
      await page.getByRole('button',{name:'Fullskjermlesing',exact:true}).focus();
      await page.keyboard.press('Enter');
      const dialog=page.getByRole('dialog',{name:/Fullskjermlesing: Agnete og havmannen/});await dialog.waitFor();
      await scan(page,width+' px fullskjermdialog');
      await dialog.getByRole('link',{name:'Gå til kjeldemerknad',exact:true}).focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(url=>url.hash==='#full-sluttnote');
      assert.equal(new URL(page.url()).pathname,'/ballade/agnete_og_havmannen/oppskrift1/');
      assert(await dialog.isVisible());
      // Native dialog kan sleppe Tab til nettlesarens adressefelt, men aldri
      // til kontrollar i den inaktive sida bak dialogen.
      for(let i=0;i<8;i++) {
        await page.keyboard.press('Tab');
        assert(await page.evaluate(()=>document.activeElement===document.body || document.querySelector('dialog').contains(document.activeElement)));
      }
      await dialog.getByRole('button',{name:'Lukk fullskjerm (Esc)',exact:true}).focus();
      await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Fullskjermlesing');
      await page.goto('https://local.test/ballade/?samanlikn=0001,0002');
      await page.locator('#samanlikn-panel-0 .ballade-oppskrift').waitFor();
      await contrast(page);await scan(page,width+' px samanlikning');
    }
    for(const slug of ['alfabetisk','tsb','agnete_og_havmannen']) {
      await page.goto('https://local.test/ballade/'+slug+'/');
      assert(await page.locator('table caption').count()>0);
      assert(await page.locator('thead th[scope="col"]').count()>0);
      assert(await page.locator('tbody th[scope="row"]').count()>0);
      assert.equal(await page.locator('tr tr').count(),0);
      await scan(page,'register '+slug);
    }
    await page.goto('https://local.test/ballade/oppskrivarar/');await contrast(page);
    await page.goto('https://local.test/ballade/register/ballader_om_ball_eng/om_ballader_eng/');
    assert(await page.locator('#ballade-lesar [lang="en-GB"]').count()>0);
    assert.equal(await page.locator('html').getAttribute('lang'),'nn');
    await scan(page,'engelsk kjeldeartikkel');
    await page.emulateMedia({reducedMotion:'reduce'});
    const motion=await page.evaluate(()=>{
      const node=document.createElement('div');node.className='skroll-hint';document.body.append(node);
      const style=getComputedStyle(node);return {animation:style.animationName,transition:style.transitionDuration,scroll:style.scrollBehavior};
    });
    assert.equal(motion.animation,'none');assert.equal(motion.transition,'0s');assert.equal(motion.scroll,'auto');
    // Serverbygd hopp-lenkje må fungere utan skript, også på sider med eige main-id.
    const plain=await browser.newContext({javaScriptEnabled:false});await plain.route('**/*',local);
    const nojs=await plain.newPage();
    for(const [url,target] of [['/ballade/agnete_og_havmannen/oppskrift1/','hovudinnhald'],['/song/kark/','song-side']]) {
      await nojs.goto('https://local.test'+url);await nojs.keyboard.press('Tab');await nojs.keyboard.press('Enter');
      assert.equal(await nojs.evaluate(()=>document.activeElement.id),target);
      assert.equal(new URL(nojs.url()).pathname,url);
    }
    await plain.close();assert.deepEqual(errors,[]);
    console.log('OK: hopp-lenkje, namngjeven modal, tastaturfokus, feltkontrast, redusert rørsle, språk og registersemantikk.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
