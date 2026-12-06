// Lokal prøve: bygg_skandering.py og ein HTTP-tenar frå rotmappa på port 8765.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.FOLKEDANS_BROWSER?{executablePath:process.env.FOLKEDANS_BROWSER}:{})});
  try {
    const page=await browser.newPage({viewport:{width:1400,height:1000}});
    const errors=[],api=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url().includes('/api/melodies/'))api.push(r.url());});
    await page.addInitScript(()=>{
      window.notes=[];
      const create=AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createBufferSource=function(){
        const context=this,source=create.call(this),start=source.start.bind(source);
        source.start=(...args)=>{window.notes.push({delay:args[0]-context.currentTime,rate:source.playbackRate.value});return start(...args);};
        return source;
      };
    });
    await page.goto('http://127.0.0.1:8765/melodi/falkvord-lommannsson/heile-songen/');
    await page.getByRole('button',{name:'Spel heile songen',exact:true}).waitFor();
    await page.waitForFunction(()=>!document.querySelector('[data-note=play]').disabled);
    assert.equal(await page.locator('.scan-verse').count(),9);
    assert.equal(await page.locator('.scan-chorus-label').count(),9);
    assert.equal(await page.locator('[data-note=variant]').isVisible(),false);
    assert.equal(await page.locator('[data-note=seek]').getAttribute('max'),'297');
    const notation=await page.locator('[data-note=notation]').textContent();
    const xml=await page.evaluate(async()=>await(await fetch(document.querySelector('[data-note=musicxml]').href)).text());
    assert.equal((xml.match(/<measure /g)||[]).length,12,'Keep only the first verse in notation and download.');

    async function seek(beat){
      await page.locator('[data-note=seek]').evaluate((n,b)=>{n.value=b;n.dispatchEvent(new Event('input'));},beat);
    }
    const first=JSON.parse(fs.readFileSync(path.join(root,'melodi/falkvord-lommannsson/heile-songen/vers.json'),'utf8'));
    for(const verse of first.karaoke.verses){
      const tokens=verse.lines.flatMap(line=>line.tokens).filter(t=>t.kind==='syllable');
      for(const token of [tokens[0],tokens[Math.floor(tokens.length/2)],tokens.at(-1)]){
        await seek((token.start+token.end)/2);
        const current=page.locator('.scan-syllable.is-singing');
        assert.equal(await current.count(),1);
        assert.equal(await current.getAttribute('data-start'),String(token.start));
        assert.equal(await current.locator('..').locator('..').getAttribute('data-verse'),String(verse.number));
      }
      assert.equal(await page.locator('[data-note=notation]').textContent(),notation,'First-verse notation stays in place.');
      assert.equal(await page.locator(`#vers-${verse.number} .scan-source img`).count(),1);
    }
    const tor=first.karaoke.verses[0].lines.flatMap(l=>l.tokens).find(t=>t.text==='Tor-');
    for(const beat of [tor.start+.1,tor.end-.1]){
      await seek(beat);
      assert.equal(await page.locator('.is-singing').getAttribute('data-start'),String(tor.start),'Hold the syllable across both notes.');
    }
    assert.equal(await page.locator('.is-singing .scan-stack').count(),2);
    const kinn=first.karaoke.verses[2].lines.flatMap(l=>l.tokens).find(t=>t.text==='kinn:');
    await seek(kinn.start+2);
    assert.equal(await page.locator('.is-singing .scan-stack').count(),1);
    assert.equal(await page.locator('.is-singing .scan-stroke').count(),3);

    await seek(0);
    await page.getByRole('button',{name:'Spel heile songen',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    const expected=first.karaoke.events.filter(e=>e.midi!==null&&!e.optional_pickup).length;
    assert.equal(await page.evaluate(()=>window.notes.length),expected,'All nine verses are scheduled on the real piano.');
    await seek(32.5);
    await page.waitForFunction(()=>document.querySelector('.scan-current')?.textContent==='Vers 2 av 9');
    await page.waitForFunction(()=>document.querySelector('#vers-2 .is-singing')?.textContent.includes('Det'));
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    const paused=await page.locator('.is-singing').getAttribute('data-start');
    await page.waitForTimeout(120);
    assert.equal(await page.locator('.is-singing').getAttribute('data-start'),paused);
    await page.getByRole('button',{name:'Stopp',exact:true}).click();
    assert.equal(await page.locator('.is-singing').count(),0);

    await page.locator('.note-settings > summary').click();
    await page.locator('[data-note=pickup]').selectOption('silence');
    await page.locator('.note-settings > summary').click();
    await page.waitForFunction(()=>!document.querySelector('[data-note=pickup]').disabled);
    const pickups=await page.evaluate(()=>window.scanKaraoke.verses.map(v=>window.scanPlayer.song.events.find(e=>Math.abs(e.start-v.start)<1e-6).midi));
    assert.deepEqual(pickups.slice(0,7),Array(7).fill(null));
    assert.ok(pickups[7]!==null&&pickups[8]!==null,'Sung pickups in verses eight and nine are retained.');
    await page.getByRole('button',{name:'Spel frå vers 8',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    await page.waitForFunction(()=>document.querySelector('#vers-8 .is-singing')?.textContent.includes('Og'));
    await page.waitForFunction(()=>{
      const word=document.querySelector('#vers-8 .is-singing').getBoundingClientRect();
      const controls=document.querySelector('.note-controls').getBoundingClientRect();
      return controls.top>=-1 && controls.top<=1 && word.top>=controls.bottom && word.bottom<=innerHeight;
    });
    await page.getByRole('button',{name:'Stopp',exact:true}).click();

    await seek(100);
    await page.screenshot({path:'/tmp/folkedans-karaoke-side.png',fullPage:true});
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.locator('#scan-follow').uncheck();
    await page.getByRole('button',{name:'Spel frå vers 9',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    await page.waitForFunction(()=>document.querySelector('#vers-9 .is-singing')?.textContent.includes('De'));
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    await page.locator('#vers-9').scrollIntoViewIfNeeded();
    await page.screenshot({path:'/tmp/folkedans-karaoke-mobil.png'});
    assert.equal(api.length,1);
    assert.ok(api[0].endsWith('/api/melodies/falkvord-lommannsson'));
    assert.deepEqual(errors,[]);
    console.log('OK: førsteversnotar, ni vers med skandering, heile visa i eitt strekk, stavingstiming, melismar, pause/stopp, spoling, versstart, opptakter og mobil.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
