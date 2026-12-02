// Ekte nettlesar med lokale melodifiler og syntetiske tabellrader.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const box={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'),box);
const groups=JSON.parse(JSON.stringify(box.window.DANSEMELODIAR));
const csv=require('papaparse').unparse(groups.map(g=>({Namn:g.aliases.at(-1),Kjelde:g.source_code,Sidetal:g.table_page,Vers:'1'})).concat([
  {Namn:'Feil bok – Falkvord Lommannsson',Kjelde:'ND',Sidetal:120},
  {Namn:'Falkvord Lommannsson',Kjelde:'NF:S',Sidetal:121}
]));

(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});
  try{
    const context=await browser.newContext({viewport:{width:1400,height:900}});
    context.setDefaultTimeout(10000);
    const requests=[],errors=[];
    let unavailable='';
    await context.route('**/*',async route=>{
      const u=new URL(route.request().url());requests.push(u.pathname);
      if(u.hostname==='local.test'){
        if(unavailable&&u.pathname.endsWith(unavailable)){unavailable='';return route.fulfill({status:503});}
        let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
        if(file!==root&&!file.startsWith(root+path.sep))return route.fulfill({status:404});
        if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
        return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
      }
      if(u.hostname==='code.jquery.com')return route.fulfill({path:require.resolve('jquery'),contentType:'application/javascript'});
      if(u.hostname==='cdn.datatables.net'&&u.pathname.endsWith('.js'))return route.fulfill({path:require.resolve('datatables.net'),contentType:'application/javascript'});
      if(u.pathname.includes('papaparse'))return route.fulfill({path:require.resolve('papaparse'),contentType:'application/javascript'});
      if(u.hostname==='docs.google.com')return route.fulfill({body:u.searchParams.get('gid')==='253840585'?csv:'Namn,Kjelde,Sidetal\nTestdans,NF:T,20',contentType:'text/csv',headers:{'access-control-allow-origin':'*'}});
      return route.fulfill({body:'',contentType:u.pathname.endsWith('.js')?'application/javascript':'text/css'});
    });
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    // Kontroller at den verkelege Web Audio-kjeda får dekoda opptak, ikkje oscillatorar.
    await page.addInitScript(()=>{
      window.noteSources=[];
      const create=AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createBufferSource=function(){
        const source=create.call(this),start=source.start.bind(source);
        source.start=(...args)=>{window.noteSources.push({duration:source.buffer?.duration,rate:source.playbackRate.value});return start(...args);};
        return source;
      };
    });
    await page.goto('https://local.test/#songdans');
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).waitFor();
    assert.equal(requests.filter(p=>p.endsWith('.mp3')).length,0,'Ingen pianofiler før avspeling');
    assert.equal(requests.filter(p=>p.startsWith('/melodi/data/')).length,0,'Ingen notefiler før opning');
    const search=page.locator('input[type=search]');
    let versions=0;
    for(const group of groups){
      await search.fill(group.aliases.at(-1));
      const trigger=page.getByRole('link',{name:`Spel notar til ${group.title}`,exact:true});
      assert.equal(await trigger.count(),1,group.title);
      await trigger.click();
      const dialog=page.getByRole('dialog');
      assert.equal(await dialog.getByRole('heading').textContent(),group.title);
      assert.match(await dialog.locator('[data-note=source]').textContent(),new RegExp(`side ${group.table_page}`));
      for(const track of group.tracks){
        if(group.tracks.length>1)await dialog.locator('[data-note=variant]').selectOption(track.id);
        await dialog.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
        const before=await page.evaluate(()=>window.noteSources.length);
        await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
        await dialog.locator('[data-note=status]').filter({hasText:'Spelar melodien.'}).waitFor();
        assert.ok(await page.evaluate(n=>window.noteSources.length>n&&window.noteSources.slice(n).every(s=>s.duration>0&&s.rate>0),before),track.id);
        await dialog.getByRole('button',{name:'Stopp',exact:true}).click();
        assert.equal(await dialog.locator('[data-note=seek]').inputValue(),'0');versions++;
      }
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await page.waitForFunction(link=>link===document.activeElement,await trigger.elementHandle());
    }
    console.log(`OK: ${groups.length} rette tabellkoplingar og ${versions} spelbare utgåver med dekoda piano.`);

    // Tempo, pause, gjentaking og kjeldefeil er prøvde på same spelar.
    await search.fill('Falkvord');
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await dialog.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await dialog.getByRole('button',{name:'Pause',exact:true}).waitFor();
    await page.waitForTimeout(120);
    await dialog.getByRole('button',{name:'Pause',exact:true}).click();
    const paused=await dialog.locator('[data-note=seek]').inputValue();await page.waitForTimeout(100);
    assert.equal(await dialog.locator('[data-note=seek]').inputValue(),paused);
    await dialog.locator('[data-note=tempo]').evaluate(n=>{n.value='100';n.dispatchEvent(new Event('input'));});
    assert.equal(await dialog.locator('[data-note=tempo-value]').textContent(),'100');
    await dialog.locator('[data-note=seek]').evaluate(n=>{n.value=Number(n.max)-.125;n.dispatchEvent(new Event('input'));});
    await dialog.getByRole('button',{name:'Hald fram',exact:true}).click();
    await dialog.locator('[data-note=status]').filter({hasText:'Melodien er ferdig.'}).waitFor();
    await dialog.locator('[data-note=repeat]').check();
    await dialog.locator('[data-note=seek]').evaluate(n=>{n.value=Number(n.max)-.125;n.dispatchEvent(new Event('input'));});
    await dialog.getByRole('button',{name:'Hald fram',exact:true}).click();await page.waitForTimeout(250);
    assert.ok(Number(await dialog.locator('[data-note=seek]').inputValue())<2);
    await dialog.getByRole('button',{name:'Stopp',exact:true}).click();
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const a11y=await page.evaluate(async()=> (await axe.run(document.querySelector('dialog'))).violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id));
    assert.deepEqual(a11y,[]);
    if(process.env.FOLKEDANS_SCREENSHOT)await page.screenshot({path:process.env.FOLKEDANS_SCREENSHOT,fullPage:true});
    await page.keyboard.press('Escape');
    unavailable='falkvord-lommannsson.json';
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).click();
    await dialog.locator('[data-note=status]').filter({hasText:'Melodien kunne ikkje hentast.'}).waitFor();
    assert.equal(await dialog.getByRole('button',{name:'Spel melodi',exact:true}).isDisabled(),true);
    await page.keyboard.press('Escape');
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).click();
    await dialog.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    await page.keyboard.press('Escape');
    await search.fill('');
    await page.getByRole('tab',{name:'Turdans',exact:true}).click();
    await page.getByText('Testdans',{exact:true}).waitFor();
    assert.equal(await page.getByRole('columnheader',{name:'Melodi',exact:true}).count(),0);
    await page.getByRole('tab',{name:'Songleik',exact:true}).click();
    await page.getByText('Testdans',{exact:true}).waitFor();
    assert.equal(await page.locator('[data-melodi]').count(),0);

    await page.setViewportSize({width:390,height:844});
    await page.goto('https://local.test/melodi/horpa/');
    await page.getByRole('button',{name:'Spel melodi',exact:true}).waitFor();
    await page.waitForFunction(()=>!document.querySelector('[data-note=play]').disabled);
    assert.equal(await page.locator('[data-note=variant] option').count(),2);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    await page.locator('[data-note=variant]').selectOption(groups.find(g=>g.id==='horpa').tracks[1].id);
    await page.getByRole('button',{name:'Spel melodi',exact:true}).waitFor();
    assert.equal(await page.locator('[data-note=seek]').inputValue(),'0');
    await page.goto('https://local.test/#songdans');
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).click();
    assert.equal(await page.getByRole('dialog').evaluate(n=>n.scrollWidth>n.clientWidth),false);
    if(process.env.FOLKEDANS_SCREENSHOT)await page.screenshot({path:process.env.FOLKEDANS_SCREENSHOT.replace('.png','-mobil.png'),fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('OK: pause/stopp, tempo, slutt, gjentaking, feilhenting med nytt forsøk, tom kolonne, modal/tastatur, Horpa-variantar, mobil og ingen alvorlege axe-funn.');
  }finally{await browser.close();}
})().catch(error=>{
  console.error(error);
  if(process.env.GITHUB_ACTIONS){
    const message=String(error.stack||error).replaceAll('%','%25').replaceAll('\r','%0D').replaceAll('\n','%0A');
    console.error('::error file=testar/melodi-nettlesar.cjs::'+message);
  }
  process.exitCode=1;
});
