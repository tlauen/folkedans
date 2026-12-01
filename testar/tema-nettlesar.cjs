// Temaregisteret skal fungere med tastatur, direkte lenkjer og utan JavaScript.
const {chromium} = require('playwright');
const axe = require('axe-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
async function local(route) {
  const url = new URL(route.request().url());
  if (url.hostname !== 'local.test') return route.fulfill({body:'',contentType:'text/css'});
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + path.sep)) return route.fulfill({status:404});
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404});
}
(async () => {
  const browser = await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER ? {executablePath:process.env.FOLKEDANS_BROWSER} : {})});
  try {
    const context = await browser.newContext();
    await context.route('**/*', local);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const width of [1440,390]) {
      await page.setViewportSize({width,height:900});
      await page.goto('https://local.test/ballade/');
      assert.equal(await page.locator('.ballade-registerkort a').count(),6);
      assert.equal(await page.locator('.tema-gruppe[open]').count(),0);
      assert(await page.locator('#ballade-innleiing').evaluate(n=>n.getBoundingClientRect().bottom<document.querySelector('#ballade-sok').getBoundingClientRect().top));
      assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);
      await page.addScriptTag({content:axe.source});
      const frontViolations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
      assert.deepEqual(frontViolations,[],width+' px framside');
      await page.getByRole('link',{name:/^Gruppe E:/}).click();
      await page.waitForFunction(()=>document.querySelector('#tema-e').open);
      assert.equal(new URL(page.url()).pathname,'/ballade/');
      await page.locator('#ballade-sporsmal').fill('Agnete');
      await page.getByRole('button',{name:'Søk',exact:true}).click();
      await page.locator('.ballade-resultat a').first().waitFor();
      assert.equal(await page.locator('#ballade-innleiing').isVisible(),false);
      assert.equal(await page.locator('#ballade-framside').isVisible(),false);
      await page.getByRole('link',{name:'Nullstill søk og filter',exact:true}).click();
      await page.locator('#ballade-innleiing').waitFor();
      await page.locator('.ballade-registerkort a[href="/ballade/oppskrivarar/"]').click();
      assert(await page.getByRole('heading',{name:'Innsamlarar og oppskrivarar',exact:true}).isVisible());
      assert.equal(await page.locator('#ballade-innleiing').count(),0);
      assert.equal(await page.locator('script[src*="/ballade/tema.js"]').count(),0);
      await page.goto('https://local.test/ballade/tema/');
      assert.equal(await page.locator('.tema-gruppe[open]').count(),1);
      await page.locator('#tema-a summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#tema-a').getAttribute('open'),null);
      await page.keyboard.press('Space');
      assert.notEqual(await page.locator('#tema-a').getAttribute('open'),null);
      await page.getByRole('button',{name:'Opne alle grupper',exact:true}).click();
      assert.equal(await page.locator('.tema-gruppe[open]').count(),5);
      await page.addScriptTag({content:axe.source});
      const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
      assert.deepEqual(violations,[],width+' px tilgjenge');
      const row=page.locator('#tema-a .tema-rad').nth(1).locator('a');
      const before=await row.evaluate(n=>getComputedStyle(n).backgroundColor);
      await row.hover();
      const after=await row.evaluate(n=>getComputedStyle(n).backgroundColor);
      assert.notEqual(before,after,'Hover må òg markere ei stripete rad');
      await page.getByRole('button',{name:'Lukk alle grupper',exact:true}).click();
      assert.equal(await page.locator('.tema-gruppe[open]').count(),0);
      await page.getByRole('link',{name:/^Gruppe E:/}).click();
      await page.waitForURL('**/#tema-e');
      // Hashen blir endra før hashchange-handsamaren opnar gruppa.
      await page.waitForFunction(()=>document.querySelector('#tema-e').open);
      assert.notEqual(await page.locator('#tema-e').getAttribute('open'),null);
      assert.equal(await page.evaluate(()=>document.activeElement.parentElement.id),'tema-e');
      assert(await page.locator('#tema-e').evaluate(n=>n.getBoundingClientRect().top>=0));
      assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);
      // Same snarveg må opne att ei gruppe som er lukka manuelt.
      await page.locator('#tema-e summary').click();
      await page.getByRole('link',{name:/^Gruppe E:/}).click();
      assert.notEqual(await page.locator('#tema-e').getAttribute('open'),null);
      const target=page.getByRole('link',{name:/Kappestrid/});
      await target.click();
      assert.equal(new URL(page.url()).pathname,'/ballade/register/lister/tema_titler/e001_e004/');
      await page.goto('https://local.test/ballade/tema/#tema-d');
      assert.notEqual(await page.locator('#tema-d').getAttribute('open'),null);
      assert(await page.locator('#tema-d').getByRole('link',{name:/Tilhøve mellom ektefolk/}).isVisible());
      await page.goto('https://local.test/ballade/tema/');
      await page.locator('#tema-c a').click();
      assert.equal(new URL(page.url()).pathname,'/ballade/register/lister/tema_titler/c001_c500/');
      console.log(width+' px: tema, tastatur, snarvegar, alle grupper, lenkjemål og axe OK');
    }
    const offline=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await offline.route('**/*',local);
    const staticPage=await offline.newPage();
    await staticPage.goto('https://local.test/ballade/');
    assert.equal(await staticPage.locator('.ballade-registerkort a:visible').count(),6);
    await staticPage.locator('#tema-e summary').click();
    assert(await staticPage.getByRole('link',{name:/Kappestrid/}).isVisible());
    await staticPage.goto('https://local.test/ballade/tema/');
    assert.equal(await staticPage.locator('.tema-opne-alle').isVisible(),false);
    await staticPage.locator('#tema-d summary').click();
    assert(await staticPage.getByRole('link',{name:/Utruskap fører til drap/}).isVisible());
    assert.deepEqual(errors,[]);
    console.log('OK: temalista fungerer òg utan JavaScript.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
