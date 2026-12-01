// Funksjonstest av heile arkivet i ekte Chromium, med lokale ressursar.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const rows = JSON.parse(fs.readFileSync(path.join(root, 'ballade/sok-oppskrifter.json'), 'utf8'));
async function testSearchableFilters(page) {
  await page.goto('https://local.test/ballade/');
  await page.locator('#ballade-filter summary').click();
  await page.locator('#sok-samlar-val').waitFor();
  assert.equal(await page.locator('input[role="combobox"]').count(),4);
  const collector=page.getByRole('combobox',{name:'Innsamlar eller oppskrivar',exact:true});
  await collector.fill('Bugge');
  assert.equal(new URL(page.url()).searchParams.has('samlar'),false,'Skriving skal berre filtrere vala');
  const options=page.locator('#sok-samlar-liste [role="option"]');
  assert(await options.count()>1);
  const bounds=await page.locator('#sok-samlar-liste').boundingBox();
  assert(bounds.y>=0 && bounds.y+bounds.height<=page.viewportSize().height,'Nedtrekket skal passe på skjermen');
  assert((await options.allTextContents()).every(text=>/bugge/i.test(text)));
  await collector.press('ArrowDown');
  const active=await collector.getAttribute('aria-activedescendant');
  const selected=await page.locator('#'+active).textContent();
  await collector.press('Enter');
  await page.waitForURL(url=>url.searchParams.get('samlar')===selected);
  await collector.fill('Bugge');
  await page.getByRole('option',{name:'Sophus Bugge',exact:true}).click();
  await page.waitForURL(url=>url.searchParams.get('samlar')==='Sophus Bugge');
  await collector.fill('xyz-ingen-val');
  await page.getByText('Ingen val passar søket.',{exact:true}).waitFor();
  await collector.press('Escape');
  assert.equal(await collector.inputValue(),'Sophus Bugge');
  assert.equal(await collector.getAttribute('aria-expanded'),'false');
  const row=rows.find(r=>r.collectorGroup==='Sophus Bugge'&&r.singerGroup!=='Ikkje oppgitt'&&r.referenceGroup.startsWith('NFS'));
  for(const [key,value] of [['stad',row.region],['kjelde',row.referenceGroup],['songar',row.singerGroup]]){
    const input=page.locator('#sok-'+key+'-val');
    await input.focus();
    const popup=page.locator('#sok-'+key+'-liste');
    assert(Math.abs((await popup.boundingBox()).width-(await input.boundingBox()).width)<2);
    if(key==='songar')assert(await popup.evaluate(n=>n.scrollHeight>n.clientHeight),'Songarlista skal kunne rullast');
    await input.fill(value);
    await page.getByRole('option',{name:value,exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get(key)===value);
  }
  const expected=rows.filter(r=>r.collectorGroup==='Sophus Bugge'&&r.region===row.region&&r.referenceGroup===row.referenceGroup&&r.singerGroup===row.singerGroup).length;
  await page.waitForFunction(n=>document.querySelector('#sok-status').textContent.startsWith(n+' av '),expected);
  const shared=page.url();await page.goto(shared);
  await page.locator('.ballade-resultat a').first().waitFor();
  for(const [key,value] of [['samlar','Sophus Bugge'],['stad',row.region],['kjelde',row.referenceGroup],['songar',row.singerGroup]]){
    assert.equal(await page.locator('#sok-'+key+'-val').inputValue(),value,'Delt URL: '+key);
  }
  await page.getByRole('link',{name:'Nullstill søk og filter',exact:true}).click();
  assert.equal(new URL(page.url()).search,'');
  await page.locator('#ballade-filter summary').click();
  await page.locator('#sok-songar-val').waitFor();
  for(const key of ['stad','samlar','kjelde','songar'])assert.equal(await page.locator('#sok-'+key).inputValue(),'');
}
(async () => {
  const browser = await chromium.launch({headless:true, ...(process.env.FOLKEDANS_BROWSER ? {executablePath:process.env.FOLKEDANS_BROWSER} : {})});
  try {
    const context = await browser.newContext();
    const requests = [], errors = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      requests.push(url.pathname);
      if (url.hostname !== 'local.test') return route.fulfill({body:'',contentType:url.pathname.endsWith('.js')?'application/javascript':'text/css'});
      let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (file !== root && !file.startsWith(root + path.sep)) return route.fulfill({status:404});
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404});
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text => { window.copiedReference = text; }}, configurable:true}));
    for (const viewport of [{width:1440,height:1000},{width:390,height:844}]) {
      console.log('Balladefunksjonar: ' + viewport.width + ' px');
      await page.setViewportSize(viewport);
      await testSearchableFilters(page);
      const before = requests.length;
      await page.goto('https://local.test' + rows[0].url);
      assert(!requests.slice(before).includes('/ballade/sok-oppskrifter.json'), 'Lesing skal ikkje laste søkjeindeksen');
      assert.equal(await page.locator('.ballade-bidra').count(),1);
      assert(await page.getByRole('heading',{name:'Hjelp oss med opplysingar',exact:true}).isVisible());
      const contribute=new URL(await page.getByRole('link',{name:'Føreslå ei endring',exact:true}).getAttribute('href'));
      assert.equal(contribute.searchParams.get('oppskrift'),rows[0].url);
      const feedback=new URL(await page.getByRole('link',{name:'Meld feil på tittel eller TSB',exact:true}).getAttribute('href'));
      assert.equal(feedback.searchParams.get('oppskrift'),rows[0].url);
      assert.equal(feedback.searchParams.get('tilbakemelding'),'1');
      await page.getByRole('button', {name:'Kopier kjeldereferanse',exact:true}).click();
      assert((await page.evaluate(() => window.copiedReference)).includes('BIN 0001'));
      assert((await page.evaluate(() => window.copiedReference)).includes('NFS M. B. Landstad'));
      await page.getByRole('button', {name:'Fullskjermlesing',exact:true}).focus();
      await page.keyboard.press('Enter');
      await page.locator('dialog[open]').waitFor();
      assert(await page.locator('dialog .ballade-oppskrift').isVisible());
      await page.keyboard.press('Escape');
      await page.locator('dialog').waitFor({state:'detached'});
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Fullskjermlesing');
      await page.emulateMedia({media:'print'});
      assert(await page.locator('.ballade-utskriftsreferanse').isVisible());
      assert(!await page.locator('.ballade-handlingar').isVisible());
      assert(await page.getByText('Ekstra opplysninger',{exact:true}).isVisible());
      if (viewport.width === 1440) await page.pdf({path:'/tmp/folkedans-ballade-utskrift.pdf',format:'A4',printBackground:true});
      await page.emulateMedia({media:'screen'});
      await page.locator('#ballade-sporsmal').fill('ramme Runinne');
      await page.getByRole('button',{name:'Søk',exact:true}).click();
      await page.locator('.ballade-resultat a').first().waitFor();
      assert(await page.locator('.ballade-resultat mark').count() > 0);
      assert((await page.locator('#sok-status').textContent()).includes('opp­skrifter'.replace('­','')));
      const searchURL = page.url();
      await page.locator('.ballade-resultat > li > a').first().click();
      await page.locator('.ballade-oppskrift mark').first().waitFor();
      await page.getByRole('button',{name:'Gå til første teksttreff'}).click();
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'MARK');
      await page.getByRole('link',{name:'← Tilbake til søket'}).click();
      await page.locator('.ballade-resultat a').first().waitFor();
      assert.equal(page.url(), searchURL);
      await page.goto('https://local.test/ballade/?q=&gruppe=A&stad=Telemark&samlar=Sophus+Bugge&tid=1800');
      await page.locator('.ballade-resultat a').first().waitFor();
      assert.equal(await page.locator('#sok-gruppe').inputValue(), 'A');
      assert.equal(await page.locator('#sok-stad').inputValue(), 'Telemark');
      assert.equal(await page.locator('#sok-samlar').inputValue(), 'Sophus Bugge');
      assert.equal(await page.locator('#sok-tid').inputValue(), '1800');
      assert.equal(await page.locator('.ballade-resultat > li').count(), 25);
      await page.getByRole('link',{name:'Neste →',exact:true}).click();
      await page.waitForURL(/p=2/);
      assert((await page.locator('.ballade-sider').textContent()).includes('Side 2'));
      await page.locator('.ballade-resultat > li > a').first().click();
      await page.getByRole('link',{name:'← Tilbake til søket'}).click();
      await page.locator('.ballade-resultat a').first().waitFor();
      assert(new URL(page.url()).searchParams.get('p') === '2');
      await page.getByRole('link',{name:'Nullstill søk og filter'}).click();
      assert(await page.locator('#ballade-framside').isVisible());
      assert.equal(await page.locator('#ballade-sporsmal').inputValue(), '');
      const refrain = rows.find(row => row.refrain.includes(' '));
      const q = refrain.refrain.split(/\s+/).slice(0,3).join(' ');
      await page.goto('https://local.test/ballade/?felt=omkvede&q=' + encodeURIComponent(q));
      await page.locator('.ballade-resultat a').first().waitFor();
      assert(await page.locator('.ballade-resultat mark').count() > 0);
      await page.goto('https://local.test' + rows[0].url);
      await page.getByRole('button',{name:'Samanlikn oppskrifter',exact:true}).click();
      await page.locator('#samanlikn-panel-0 .ballade-oppskrift').waitFor();
      assert.equal(new URL(page.url()).searchParams.get('samanlikn'), '0001,0005', 'Oppskrift 7 skal føreslå oppskrift 8 i A004');
      if (viewport.width === 390) {
        assert(!await page.locator('#samanlikn-panel-1').isVisible());
        await page.getByRole('tab',{name:'Høgre oppskrift',exact:true}).click();
        await page.locator('#samanlikn-panel-1 .ballade-oppskrift').waitFor();
        assert(!await page.locator('#samanlikn-panel-0').isVisible());
        await page.keyboard.press('ArrowLeft');
        assert.equal(await page.getByRole('tab',{name:'Venstre oppskrift'}).getAttribute('aria-selected'), 'true');
      } else {
        await page.locator('#samanlikn-panel-1 .ballade-oppskrift').waitFor();
        assert(await page.locator('#samanlikn-panel-1').isVisible());
      }
      await page.locator('#samanlikn-sok-0').fill('3727');
      const target = rows.find(row => row.bin === '3727');
      assert(target);
      await page.locator('#samanlikn-val-0').selectOption(target.bin);
      await page.waitForFunction(bin => document.querySelector('#samanlikn-panel-0 .ballade-oppskrift')?.dataset.bin === bin, target.bin);
      assert(new URL(page.url()).searchParams.get('samanlikn').startsWith(target.bin + ','));
      await page.reload();
      await page.locator('#samanlikn-panel-0 .ballade-oppskrift').waitFor();
      assert.equal(await page.locator('#samanlikn-panel-0 .ballade-oppskrift').getAttribute('data-bin'), target.bin);
      assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false);
      await page.screenshot({path:'/tmp/folkedans-ballade-samanlikning-' + viewport.width + '.png',fullPage:true});
      await page.goto('https://local.test/ballade/?q=havmannen&gruppe=A');
      await page.locator('.ballade-resultat a').first().waitFor();
      assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false);
      await page.screenshot({path:'/tmp/folkedans-ballade-sok-' + viewport.width + '.png',fullPage:true});
    }
    // Bruk nummerrekkjefølgja i balladelista, ikkje BIN-/filrekkjefølgja.
    for (const [url, expected] of [
      ['/ballade/agnete_og_havmannen/oppskrift10/', '0445,0446'],
      ['/ballade/agnete_og_havmannen/oppskrift33/', '0455,0443'],
      ['/ballade/krakevisa/oppskrift61/', '3250,3241']
    ]) {
      await page.goto('https://local.test' + url);
      await page.getByRole('button',{name:'Samanlikn oppskrifter',exact:true}).click();
      await page.waitForURL(url=>url.searchParams.get('samanlikn')===expected);
      await page.locator('#samanlikn-panel-0 .ballade-oppskrift').waitFor();
    }
    assert.equal(await page.locator('#samanlikn-val-0 option').count(),131,'Alle oppskrifter av Kråkevisa skal kunne veljast utan søk');
    await page.goto('https://local.test/ballade/vinna_moy_med_runer/oppskrift1/');
    await page.getByRole('button',{name:'Samanlikn oppskrifter',exact:true}).click();
    await page.getByText('Det finst berre éi oppskrift av denne balladen i arkivet.',{exact:true}).waitFor();
    assert.equal(new URL(page.url()).pathname,'/ballade/vinna_moy_med_runer/oppskrift1/');
    await page.goto('https://local.test/ballade/?q=xyz-ingen-treff');
    await page.getByText('Ingen treff. Prøv færre ord eller fjern eit filter.').waitFor();
    await page.goto('https://local.test/ballade/?samanlikn=0001,ugyldig');
    await page.waitForFunction(() => document.getElementById('sok-status').textContent.includes('gyldige BIN'));
    // Gamle adresser fører til same BIN og bevarer søkjekontekst og noteanker.
    const oldPath = rows[0].url.replace('/oppskrift', '/variant');
    await page.goto('https://local.test' + oldPath + '?treff=Runinne#sluttnote');
    await page.waitForURL(url => url.pathname === rows[0].url);
    await page.locator('.ballade-oppskrift mark').first().waitFor();
    assert.equal(new URL(page.url()).searchParams.get('treff'), 'Runinne');
    assert.equal(new URL(page.url()).hash, '#sluttnote');
    assert.equal(await page.locator('.ballade-oppskrift').getAttribute('data-bin'), '0001');
    // Manuell kopiering og ugyldige returlenkjer skal ikkje sperre lesaren.
    await page.goto('https://local.test' + rows[0].url + '?fra=' + encodeURIComponent('http://['));
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:undefined, configurable:true}));
    await page.getByRole('button',{name:'Kopier kjeldereferanse',exact:true}).click();
    assert((await page.locator('.referanse-kopi').inputValue()).includes('BIN 0001'));
    await page.goto('https://local.test/ballade/?q=' + encodeURIComponent('<img src=x onerror=alert(1)>'));
    await page.getByText('Ingen treff. Prøv færre ord eller fjern eit filter.').waitFor();
    assert.equal(await page.locator('#sok-resultat img').count(), 0);
    // Ein nettverksfeil må kunne prøvast igjen utan omlasting.
    let fail = true;
    await context.route('**/sok-oppskrifter.json*', route => fail ? route.fulfill({status:503}) : route.fulfill({path:path.join(root,'ballade/sok-oppskrifter.json')}));
    await page.goto('https://local.test/ballade/');
    await page.locator('#ballade-sporsmal').fill('A 047');
    await page.getByRole('button',{name:'Søk',exact:true}).click();
    await page.waitForFunction(() => document.getElementById('sok-status').textContent.includes('Prøv søket igjen'));
    assert(await page.locator('#ballade-framside').isVisible());
    fail = false;
    await page.getByRole('button',{name:'Søk',exact:true}).click();
    await page.locator('.ballade-resultat a').first().waitFor();
    assert((await page.locator('#sok-resultat').textContent()).includes('Agnete'));
    const touch=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:700}});
    await touch.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.hostname!=='local.test')return route.fulfill({body:'',contentType:'text/css'});
      let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
      if(!file.startsWith(root+path.sep))return route.fulfill({status:404});
      if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
    });
    const mobile=await touch.newPage();
    await mobile.goto('https://local.test/ballade/');
    await mobile.locator('#ballade-filter summary').tap();
    const touchField=mobile.locator('#sok-samlar-val');await touchField.waitFor();
    await touchField.tap();await touchField.fill('Bugge');
    await mobile.getByRole('option',{name:'Sophus Bugge',exact:true}).tap();
    await mobile.waitForURL(url=>url.searchParams.get('samlar')==='Sophus Bugge');
    assert.equal(await touchField.inputValue(),'Sophus Bugge');
    await touch.close();
    assert.deepEqual(errors, []);
    console.log('OK: tekstsøk, omkvede, filter, delbare URL-ar, tilbake, samanlikning, tastatur, fullskjerm, referanse og utskriftsvising.');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
