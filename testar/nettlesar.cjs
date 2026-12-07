// Hovudlaus nettlesarkontroll med lokale ressursar og syntetisk CSV.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const csv = require('papaparse').unparse([
  {Namn:'Testdans',Kjelde:'NF:S',Sidetal:'72',Rettleiing:'https://example.org/rettleiing',Lydopptak:'https://example.org/lyd" target="_blank">Lyd</a>'},
  {Namn:'<img src=x onerror="window.reviewProof=1">',Kjelde:'',Sidetal:'',Rettleiing:'',Lydopptak:'javascript:alert(1)'}
]);
(async () => {
  const browser = await chromium.launch({headless:true, ...(process.env.FOLKEDANS_BROWSER ? {executablePath:process.env.FOLKEDANS_BROWSER} : {})});
  try {
    console.log('Nettlesar starta');
    const context = await browser.newContext();
    context.setDefaultTimeout(10000);
    context.setDefaultNavigationTimeout(15000);
    const requests = [], errors = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url()); requests.push(url.pathname);
      if (url.pathname.includes('/skript/kjelder/lister/')) return route.fulfill({body:csv,contentType:'text/csv'});
      if (url.hostname === 'local.test') {
        let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
        if (file !== root && !file.startsWith(root + path.sep)) return route.fulfill({status:404});
        if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
        if (!fs.existsSync(file) && !path.extname(file)) file += '/index.html';
        return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path:file}) : route.fulfill({status:404});
      }
      if (url.hostname === 'code.jquery.com') return route.fulfill({path:require.resolve('jquery'),contentType:'application/javascript'});
      if (url.hostname === 'cdn.datatables.net' && url.pathname.endsWith('.js')) return route.fulfill({path:require.resolve('datatables.net'),contentType:'application/javascript'});
      if (url.pathname.includes('papaparse')) return route.fulfill({path:require.resolve('papaparse'),contentType:'application/javascript'});
      if (url.hostname === 'docs.google.com' || url.pathname.includes('/skript/kjelder/lister/')) return route.fulfill({body:csv,contentType:'text/csv',headers:{'access-control-allow-origin':'*'}});
      // Fontar og analyse er ikkje nødvendige for lokal funksjonstest.
      return route.fulfill({body:'',contentType:url.pathname.endsWith('.js')?'application/javascript':'text/css'});
    });
    console.log('Testprofil klar');
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
      await page.setViewportSize(viewport);
      for (const url of ['/ballade/oppskrivarar/','/ballade/songarar/','/ballade/kjelder/','/ballade/geografi/','/ballade/geografi/telemark/','/ballade/geografi/telemark/kviteseid/','/ballade/gruppe/naturmytiske/','/ballade/agnete_og_havmannen/oppskrift1/','/song/kark/','/innhald/','/bilbokvadi/','/kjelder/','/']) {
        console.log(viewport.width + ' px: ' + url);
        const firstRequest = requests.length;
        await page.goto('https://local.test' + url);
        await page.locator('nav.toppmeny').waitFor();
        assert.equal(await page.locator('#årstal').textContent(),String(new Date().getFullYear()));
        assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false, url);
        if(url.startsWith('/ballade/')) {
          const padding=await page.locator('main.omslag').evaluate(n=>parseFloat(getComputedStyle(n).paddingLeft));
          assert(viewport.width>=800 ? padding>=48 : padding<=20,'Sidemarg desktop/mobil: '+url);
        }
        assert(!requests.slice(firstRequest).some(url => /sok(?:-titlar)?\.json|urlar\.json/.test(url)), url);
        if (['/ballade/oppskrivarar/','/ballade/songarar/','/ballade/kjelder/'].includes(url)) {
          assert(await page.locator('#register-liste li').count() > 10);
          await page.locator('#register-filter').fill('xyz-ingen-treff');
          assert.equal(await page.locator('#register-liste li:visible').count(), 0);
          await page.locator('#register-filter').fill('');
          await page.locator('#register-liste a').first().click();
          assert(await page.locator('[data-oppskrift]').count() > 0);
        }
        if (url === '/bilbokvadi/') assert.equal(await page.locator('#bilbokvadi-liste li').count(),9);
        if (url === '/ballade/gruppe/naturmytiske/' && viewport.width === 390) {
          assert(await page.locator('.ballade-rulle').evaluate(node => node.scrollWidth > node.clientWidth));
        }
        if (url === '/innhald/') assert.equal(await page.locator('#songListe .liste-meta').count(), 13);
        if (url === '/') {
          await page.locator('#dansTabell tbody').getByText('Testdans',{exact:true}).waitFor();
          assert.equal(await page.locator('#dansTabell tbody img').count(),0);
          assert.equal(await page.evaluate(() => window.reviewProof),undefined);
          await page.getByRole('tab',{name:'Turdans',exact:true}).click();
          await page.getByRole('tab',{name:'Turdans',exact:true}).getAttribute('aria-selected').then(value=>assert.equal(value,'true'));
        }
      }
      await page.goto('https://local.test/ballade/gruppe/naturmytiske/');
      await page.locator('#ballade-sporsmal').fill('A 047');
      await page.getByRole('button',{name:'Søk',exact:true}).click();
      await page.locator('#sok-resultat a').first().waitFor();
      assert((await page.locator('#sok-resultat').textContent()).includes('Agnete'));
      await page.locator('#sok-resultat a').first().click();
      await page.locator('#ballade-lesar h1').waitFor();
    }
    await page.goto('https://local.test/ballade/sivard_snarensvend/oppskrift1/');
    assert.equal(await page.locator('#ballade-lesar h1').textContent(),'Sivard Snarensvend');
    assert(await page.locator('#ballade-lesar').isVisible());
    await page.goto('https://local.test/ballade/agnete_og_havmannen/oppskrift1/');
    await page.locator('.ballade-utforsk a[href^="/ballade/geografi/"]').last().click();
    assert((await page.locator('#ballade-lesar h1').textContent()).includes('Kviteseid'));
    assert(await page.locator('a[href="/ballade/agnete_og_havmannen/oppskrift1/"]').count());
    // Navigasjon og songoversikt skal finnast også når JavaScript er av.
    const offline = await browser.newContext({javaScriptEnabled:false});
    await offline.route('**/*', async route => {
      const u = new URL(route.request().url());
      let file = path.resolve(root,'.'+u.pathname);
      if ((file !== root && !file.startsWith(root+path.sep)) || u.hostname !== 'local.test') return route.fulfill({body:''});
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file += '/index.html';
      return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404});
    });
    const plain = await offline.newPage();
    await plain.goto('https://local.test/innhald/');
    assert.equal(await plain.locator('#songListe .liste-meta').count(),13);
    assert(await plain.locator('nav.toppmeny').isVisible());
    await plain.goto('https://local.test/ballade/gruppe/naturmytiske/');
    assert.equal(await plain.locator('#ballade-lesar h1').textContent(),'Naturmytiske balladar');
    await plain.goto('https://local.test/ballade/geografi/');
    assert.equal(await plain.locator('#ballade-lesar h1').textContent(),'Geografisk register');
    await plain.goto('https://local.test/ballade/songarar/');
    assert(await plain.locator('#register-liste a').count() > 100);
    await offline.close();
    assert.deepEqual(errors,[]);
    if (process.env.FOLKEDANS_SCREENSHOT) {
      await page.goto('https://local.test/ballade/gruppe/naturmytiske/');
      await page.screenshot({path:process.env.FOLKEDANS_SCREENSHOT,fullPage:true});
    }
    console.log('OK: ekte nettlesar, desktop og mobil, tabell, søk, namngitte tillegg og HTML utan JavaScript.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
