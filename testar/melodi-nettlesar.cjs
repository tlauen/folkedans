// Ekte nettlesar med lokale melodifiler og syntetiske tabellrader.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const box={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'),box);
// Songdansbok-regresjonen brukar songkjelde og songtekst; andre bøker har eigne kontrollar.
const groups=JSON.parse(JSON.stringify(box.window.DANSEMELODIAR)).filter(g=>!g.aggregate&&!g.id.startsWith('nft-')&&!g.id.startsWith('nd-'));
const sourceTracks=JSON.parse(fs.readFileSync(path.join(root,'notar/songdansar.json'),'utf8')).tracks.concat(JSON.parse(fs.readFileSync(path.join(root,'redaksjon/data/turdans-pilot.json'),'utf8')).map(t=>({...t,key_fifths:-1,lyrics:[]})));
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
    let unavailable='',activeOverride=false,failFeedback=true,summaryUnavailable=false;
    let publicSummary={up:7,down:2,tempos:[80],tempo_count:4};const feedbackPayloads=[];
    await context.route('**/*',async route=>{
      const u=new URL(route.request().url());requests.push(u.pathname);
      if(u.pathname.endsWith('/summary')&&u.pathname.startsWith('/api/melodies/')){
        return route.fulfill({status:summaryUnavailable?503:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({id:u.pathname.split('/')[3],revision:u.searchParams.get('revision'),...publicSummary})});
      }
      if(u.pathname==='/api/melodies/feedback'){
        feedbackPayloads.push(route.request().postDataJSON());
        const fail=failFeedback;failFeedback=false;
        if(!fail)publicSummary={up:7,down:3,tempos:[90],tempo_count:5};
        return route.fulfill({status:fail?503:201,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(fail?{error:'Prøv igjen – syntetisk nettverksfeil.'}:{id:'synthetic-feedback'})});
      }
      if(u.hostname==='folkedans-redaksjon.vercel.app'&&u.pathname.startsWith('/api/melodies/')){
        return route.fulfill({status:activeOverride?200:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(activeOverride?{revision:'test-approved',content_hash:'a'.repeat(64),tempo:95,xml_url:'https://local.test/test-approved.musicxml'}:{})});
      }
      if(u.pathname==='/test-approved.musicxml')return route.fulfill({contentType:'application/xml',body:fs.readFileSync(path.join(root,'melodi/data/falkvord-lommannsson.musicxml'),'utf8').replace('<step>A</step>','<step>G</step>')});
      if(u.pathname.includes('/skript/kjelder/lister/'))return route.fulfill({body:u.pathname.endsWith('/songdans.csv')?csv:'Namn,Kjelde,Sidetal\nTestdans,NF:T,20',contentType:'text/csv'});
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
      window.audioSessionTypes=[];
      window.sessionAtResume=[];
      let sessionType='auto';
      Object.defineProperty(navigator,'audioSession',{configurable:true,value:{
        get type(){return sessionType},
        set type(value){sessionType=value;window.audioSessionTypes.push(value)},
      }});
      const resume=AudioContext.prototype.resume;
      AudioContext.prototype.resume=function(){window.sessionAtResume.push(navigator.audioSession?.type);return resume.call(this)};
      const create=AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createBufferSource=function(){
        const audioContext=this,source=create.call(this),start=source.start.bind(source);
        source.start=(...args)=>{window.noteSources.push({duration:source.buffer?.duration,rate:source.playbackRate.value,startDelay:args[0]-audioContext.currentTime});return start(...args);};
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
        if (!await dialog.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await dialog.locator('.note-settings > summary').click();
        await dialog.locator('[data-note=instrument]').selectOption('piano');
        assert.equal(await dialog.locator('[data-note=pickup-label]').isVisible(),track.optional_pickup_duration>0 || !!track.optional_inner_notes?.length,track.id);
        const renderedText=await dialog.locator('[data-note=notation] svg text').allTextContents();
        const keyGlyphs=await dialog.locator('[data-note=notation] .vf-keysignature').evaluateAll(groups=>groups[0]?.querySelectorAll('path').length||0);
        assert.equal(keyGlyphs,Math.abs(sourceTracks.find(t=>t.id===track.id).key_fifths),track.id+': visible fixed key signature');
        const syllables=sourceTracks.find(t=>t.id===track.id).lyrics.flat().filter(Boolean).map(w=>w.replace(/-$/,''));
        for(const syllable of new Set(syllables))assert.ok(renderedText.includes(syllable),track.id+': visible lyric '+syllable);
        const layout=await page.evaluate(async t=>{
          const xml=await (await fetch('/'+t.musicxml)).text();
          const parsed=window.folkedansNotar.readMusicXml(xml,t.tempo,t.beat_unit);
          const doc=new DOMParser().parseFromString(parsed.xml,'application/xml');
          return Array.from(doc.querySelectorAll('measure')).map((m,i)=>({
            number:Number(m.getAttribute('number')),start:parsed.song.measures.find(played=>played.source_measure===i+1).start,
          }));
        },track);
        for(const number of track.book_system_starts || []){
          const index=layout.findIndex(m=>m.number===number);
          assert.ok(index>0,`${track.id}: book break ${number} exists`);
          const tops=[];
          for(const beat of [layout[index].start-.2,layout[index].start+.1]){
            await dialog.locator('[data-note=seek]').evaluate((n,b)=>{n.value=b;n.dispatchEvent(new Event('input'));},beat);
            tops.push(await dialog.locator('[data-current-note] .vf-notehead').first().evaluate(n=>n.getBoundingClientRect().top-document.querySelector('dialog [data-note=notation]').getBoundingClientRect().top));
          }
          assert.ok(tops[1]>tops[0]+30,`${track.id}: new row at ${number}: ${tops}`);
        }
        if(track.id==='bind-deg-ein-blomekrans'){
          assert.equal(layout.length,16,'Only the sixteen written measures are rendered.');
          assert.equal(renderedText.filter(t=>t==='Bind').length,1,'First line is printed once.');
          const notes=[];
          for(const beat of [0,24,48,72,0,48]){
            await dialog.locator('[data-note=seek]').evaluate((n,b)=>{n.value=b;n.dispatchEvent(new Event('input'));},beat);
            notes.push(await dialog.locator('[data-current-note]').first().evaluate(n=>n.id||n.outerHTML));
          }
          assert.equal(notes[0],notes[1],'First repeat returns to the same printed note.');
          assert.equal(notes[2],notes[3],'Second repeat returns to measure nine.');
          assert.equal(notes[0],notes[4],'Seeking backward resets the repeat iterator.');
          assert.equal(notes[2],notes[5],'Seeking forward crosses the repeat correctly.');
          assert.notEqual(notes[0],notes[2]);
        }
        if ((track.score_images || []).length) {
        await dialog.locator('.note-original summary').click();
        await dialog.locator('[data-note=scores] img').evaluateAll(images=>Promise.all(images.map(async image=>{image.loading='eager';try{await image.decode();}catch(error){throw Error(image.src+': '+error.message);}})));
        assert.equal(await dialog.locator('[data-note=scores] img').count(),track.score_images.length,track.id);
        await dialog.locator('.note-original summary').click();
        } else assert.equal(await dialog.locator('.note-original').isVisible(),false,track.id+': no empty image disclosure');
        await dialog.locator('[data-note=seek]').evaluate(n=>{n.value=0;n.dispatchEvent(new Event('input'));});
        const before=await page.evaluate(()=>window.noteSources.length);
        await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
        await dialog.locator('[data-note=status]').filter({hasText:'Spelar melodien.'}).waitFor();
        assert.ok(await page.evaluate(n=>window.noteSources.length>n&&window.noteSources.slice(n).every(s=>s.duration>0&&s.rate>0),before),track.id);
        if(track.id==='dvergemoy'){
          assert.match(await dialog.locator('[data-note=tempo-unit]').textContent(),/punktert halvnote/);
          const delays=await page.evaluate(n=>window.noteSources.slice(n,n+2).map(s=>s.startDelay),before);
          assert.ok(Math.abs(delays[1]-delays[0]-.4)<.04,'Dvergemøy: the first half note lasts 0.4 seconds at 100 song beats/min.');
          await dialog.getByRole('button',{name:'Stopp',exact:true}).click();
          await dialog.locator('[data-note=tempo]').evaluate(n=>{n.value=160;n.dispatchEvent(new Event('input'));});
          const beforeFast=await page.evaluate(()=>window.noteSources.length);
          await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
          await dialog.locator('[data-note=status]').filter({hasText:'Spelar melodien.'}).waitFor();
          const fast=await page.evaluate(n=>window.noteSources.slice(n,n+2).map(s=>s.startDelay),beforeFast);
          assert.ok(Math.abs(fast[1]-fast[0]-.25)<.04,'At 160 song beats/min the first half note lasts 0.25 seconds.');
          assert.equal(await dialog.locator('[data-note=tempo-value]').inputValue(),'160');
        }
        await dialog.getByRole('button',{name:'Stopp',exact:true}).click();
        assert.equal(await dialog.locator('[data-note=seek]').inputValue(),'0');versions++;
      }
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await page.waitForFunction(link=>link===document.activeElement,await trigger.elementHandle());
    }
    console.log(`OK: ${groups.length} rette tabellkoplingar og ${versions} spelbare utgåver med dekoda piano.`);
    assert.ok(await page.evaluate(n=>window.audioSessionTypes.length>=n&&window.audioSessionTypes.every(t=>t==='playback'),versions),'Select the music playback session on each play.');
    assert.ok(await page.evaluate(n=>window.sessionAtResume.length>=n&&window.sessionAtResume.every(t=>t==='playback'),versions),'Configure the session before resuming audio.');
    await page.evaluate(()=>Object.defineProperty(navigator,'audioSession',{configurable:true,value:undefined}));

    const repeatedNotes=await page.evaluate(async()=>{
      const xml='<score-partwise><part><measure><attributes><divisions>1</divisions><time><beats>1</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note></measure><measure><note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration></note><barline><repeat direction="backward" times="3"/></barline></measure></part></score-partwise>';
      const parsed=window.folkedansNotar.readMusicXml(xml);
      const host=document.createElement('div');host.style.width='800px';document.body.append(host);
      const score=await window.folkedansNotar.createScore(host,parsed.xml,new URL('https://local.test/'));
      const notes=[];
      for(const beat of [0,2,4,5,0]){score.paint(beat);notes.push(host.querySelector('[data-current-note]').id);}
      score.destroy();host.remove();return notes;
    });
    assert.equal(repeatedNotes[0],repeatedNotes[1]);
    assert.equal(repeatedNotes[0],repeatedNotes[2],'Uploaded repeat count of three is honored.');
    assert.notEqual(repeatedNotes[0],repeatedNotes[3]);
    assert.equal(repeatedNotes[0],repeatedNotes[4]);

    assert.ok(requests.some(p=>p.endsWith('/summary')));
    // Tempo, pause, gjentaking og kjeldefeil er prøvde på same spelar.
    await search.fill('Falkvord');
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await dialog.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    assert.equal(await dialog.locator('[data-note=phrase]').isHidden(),true);
    await dialog.locator('[data-note=summary-body]').waitFor({state:'visible'});
    assert.equal(await dialog.locator('[data-note=summary-up]').textContent(),'👍 7 har gitt tommel opp.');
    assert.ok(await dialog.evaluate(n=>{const summary=n.querySelector('[data-note=summary]').getBoundingClientRect(),tempo=n.querySelector('[data-note=tempo-value]').getBoundingClientRect();return summary.top>=tempo.bottom&&summary.top-tempo.bottom<100;}),'Summary is placed next to the tempo controls.');
    assert.equal(await dialog.locator('[data-note=summary-tempo]').textContent(),'Tempoet flest har føreslått (4), er 80 slag/min.');
    assert.ok(await dialog.locator('[data-note=notation] svg').count()>0);
    assert.equal(await dialog.locator('[data-note=notation] [data-beat]').getAttribute('data-beat'),'0');
    assert.equal(await dialog.locator('[data-note=scores] img').count(),1);
    await dialog.locator('.note-original summary').click();
    await dialog.locator('[data-note=scores] img').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('dialog [data-note=scores] img')?.naturalWidth>0);
    await dialog.locator('[data-note=play]').scrollIntoViewIfNeeded();
    assert.ok((await dialog.locator('[data-note=book]').getAttribute('href')).endsWith('page=120'));
    assert.equal(await dialog.locator('a[href*="nb.no/items/"]').count(),1);
    assert.equal(await dialog.getByRole('link',{name:'Opne eiga avspelingsside',exact:true}).count(),1);
    assert.notEqual(await dialog.getByRole('link',{name:'Last ned MusicXML',exact:true}).getAttribute('download'),null);
    assert.ok((await dialog.locator('[data-note=musicxml]').getAttribute('href')).includes('falkvord-lommannsson.musicxml?v='));
    assert.equal(await dialog.locator('[data-note=pickup]').inputValue(),'silence');
    if (!await dialog.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await dialog.locator('.note-settings > summary').click();
    await dialog.locator('[data-note=pickup]').selectOption('silence');
    await page.waitForFunction(()=>!document.querySelector('dialog [data-note=pickup]').disabled);
    const beforeSilent=await page.evaluate(()=>window.noteSources.length);
    await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await dialog.getByRole('button',{name:'Pause',exact:true}).waitFor();
    const nonRest=JSON.parse(fs.readFileSync(path.join(root,'melodi/data/falkvord-lommannsson.json'),'utf8')).events.filter(n=>n.midi!==null).length;
    const silentSources=await page.evaluate(n=>window.noteSources.slice(n),beforeSilent);
    assert.equal(silentSources.length,nonRest-1,'Silent pickup does not schedule its note.');
    assert.ok(silentSources[0].startDelay>.2&&silentSources[0].startDelay<.5,'First full bar retains the pickup duration.');
    await dialog.getByRole('button',{name:'Stopp',exact:true}).click();
    if (!await dialog.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await dialog.locator('.note-settings > summary').click();
    await dialog.locator('[data-note=pickup]').selectOption('note');
    await page.waitForFunction(()=>!document.querySelector('dialog [data-note=pickup]').disabled);
    const positions=[];
    for(const beat of [.5,6.5,9.5,18.5,21.5,30.5]){
      await dialog.locator('[data-note=seek]').evaluate((n,value)=>{n.value=String(value);n.dispatchEvent(new Event('input'));},beat);
      positions.push(await dialog.locator('[data-current-note] .vf-notehead').first().evaluate(n=>n.getBoundingClientRect().top-document.querySelector('dialog [data-note=notation]').getBoundingClientRect().top));
    }
    assert.ok(Math.abs(positions[0]-positions[1])<50,'Book row 1 contains measures 1–3.');
    assert.ok(Math.abs(positions[2]-positions[3])<50,'Book row 2 contains measures 4–7.');
    assert.ok(Math.abs(positions[4]-positions[5])<50,'Book row 3 contains measures 8–11.');
    assert.ok(positions[2]>positions[0]+50&&positions[4]>positions[2]+50,'New rows begin at measures 4 and 8.');
    await dialog.locator('[data-note=seek]').evaluate(n=>{n.value='.5';n.dispatchEvent(new Event('input'));});
    assert.equal(await dialog.locator('[data-note=notation] [data-beat]').getAttribute('data-beat'),'0.5');
    assert.equal(await dialog.locator('[data-current-note]').count(),1);
    assert.ok(await dialog.locator('[data-current-note]').evaluate(n=>n.outerHTML.includes('#8b0000')));
    assert.ok(await dialog.locator('.note-position-marker').isVisible());
    assert.equal(await dialog.locator('img[id^=cursorImg]:visible').count(),0);
    await dialog.locator('[data-note=seek]').evaluate(n=>{n.value='0';n.dispatchEvent(new Event('input'));});
    await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await dialog.getByRole('button',{name:'Pause',exact:true}).waitFor();
    await page.waitForTimeout(120);
    await dialog.getByRole('button',{name:'Pause',exact:true}).click();
    const paused=await dialog.locator('[data-note=seek]').inputValue();await page.waitForTimeout(100);
    assert.equal(await dialog.locator('[data-note=seek]').inputValue(),paused);
    await dialog.locator('[data-note=tempo]').evaluate(n=>{n.value='100';n.dispatchEvent(new Event('input'));});
    assert.equal(await dialog.locator('[data-note=tempo-value]').inputValue(),'100');
    await dialog.locator('[data-note=seek]').evaluate(n=>{n.value=Number(n.max)-.125;n.dispatchEvent(new Event('input'));});
    await dialog.getByRole('button',{name:'Hald fram',exact:true}).click();
    await dialog.locator('[data-note=status]').filter({hasText:'Melodien er ferdig.'}).waitFor();
    if (!await dialog.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await dialog.locator('.note-settings > summary').click();
    await dialog.locator('[data-note=repeat]').check();
    await dialog.locator('[data-note=seek]').evaluate(n=>{n.value=Number(n.max)-.125;n.dispatchEvent(new Event('input'));});
    await dialog.getByRole('button',{name:'Hald fram',exact:true}).click();await page.waitForTimeout(250);
    assert.ok(Number(await dialog.locator('[data-note=seek]').inputValue())<2);
    await dialog.getByRole('button',{name:'Stopp',exact:true}).click();
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const a11y=await page.evaluate(async()=> (await axe.run(document.querySelector('dialog'))).violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id));
    assert.deepEqual(a11y,[]);
    if(process.env.FOLKEDANS_SCREENSHOT)await page.screenshot({path:process.env.FOLKEDANS_SCREENSHOT,fullPage:true});
    // Closing during an asynchronous pickup redraw must cancel automatic resumption.
    await page.evaluate(()=>{
      const lib=window.folkedansNotar;lib.originalCreateScore=lib.createScore;
      lib.createScore=async(...args)=>{await new Promise(resolve=>setTimeout(resolve,150));return lib.originalCreateScore(...args);};
    });
    await dialog.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await dialog.getByRole('button',{name:'Pause',exact:true}).waitFor();
    if (!await dialog.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await dialog.locator('.note-settings > summary').click();
    await dialog.locator('[data-note=pickup]').selectOption('silence');
    await page.keyboard.press('Escape');
    const afterClose=await page.evaluate(()=>window.noteSources.length);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(()=>window.noteSources.length),afterClose,'Closing the player cancels resumption after pickup changes.');
    await page.evaluate(()=>{window.folkedansNotar.createScore=window.folkedansNotar.originalCreateScore;});
    unavailable='falkvord-lommannsson.musicxml';
    await page.getByRole('link',{name:'Spel notar til Falkvord Lommannsson',exact:true}).click();
    await dialog.locator('[data-note=status]').filter({hasText:'Notane kunne ikkje hentast.'}).waitFor();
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
    await page.getByRole('dialog').locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    assert.equal(await page.getByRole('dialog').evaluate(n=>n.scrollWidth>n.clientWidth),false);
    await page.getByRole('dialog').locator('.note-score').scrollIntoViewIfNeeded();
    await page.getByRole('dialog').locator('[data-note=seek]').evaluate(n=>{n.value='24.5';n.dispatchEvent(new Event('input'));});
    assert.ok(await page.getByRole('dialog').locator('.note-score').evaluate(n=>n.scrollHeight===n.clientHeight&&n.scrollWidth===n.clientWidth),'The score has no nested scrolling on mobile.');
    assert.ok(await page.getByRole('dialog').locator('[data-current-note]').count()>0,'The current note itself is marked.');
    if(process.env.FOLKEDANS_SCREENSHOT)await page.screenshot({path:process.env.FOLKEDANS_SCREENSHOT.replace('.png','-mobil.png'),fullPage:true});
    // Feedback preserves the musical location/version, and retry reuses the submission ID.
    await page.goto('https://local.test/melodi/falkvord-lommannsson/');
    await page.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    assert.equal(await page.locator('a[href*="nb.no/items/"]').count(),1);
    assert.equal(await page.locator('[data-note=page]').isHidden(),true);
    await page.locator('.note-feedback summary').click();
    await page.locator('[data-note=seek]').evaluate(n=>{n.value='6.5';n.dispatchEvent(new Event('input'));});
    await page.locator('[data-note=wrong]').click();
    await page.locator('[data-note=feedback-comment]').fill('Syntetisk test: sjekk denne tonen.');
    await page.locator('[data-note=tempo]').evaluate(n=>{n.value='90';n.dispatchEvent(new Event('input'));});
    await page.locator('[data-note=suggest-tempo]').check();
    await page.locator('[data-note=send-feedback]').click();
    await page.locator('[data-note=feedback-status]').filter({hasText:'Prøv igjen'}).waitFor();
    await page.locator('[data-note=send-feedback]').click();
    await page.locator('[data-note=feedback-status]').filter({hasText:'Takk!'}).waitFor();
    await page.locator('[data-note=summary-tempo]').filter({hasText:'Tempoet flest har føreslått (5), er 90 slag/min.'}).waitFor();
    assert.equal(await page.locator('[data-note=summary-down]').textContent(),'👎 3 har gitt tommel ned.');
    assert.equal(feedbackPayloads.length,2);
    assert.deepEqual(feedbackPayloads[0],feedbackPayloads[1]);
    assert.equal(feedbackPayloads[0].beat,6.5);assert.equal(feedbackPayloads[0].tempo,90);
    assert.equal(feedbackPayloads[0].rating,'wrong');
    assert.equal(feedbackPayloads[0].revision,groups[0].tracks[0].revision);
    // Approved XML governs both sound and marker; a new standard tempo is fetched as well.
    activeOverride=true;
    await page.reload();
    await page.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    assert.equal(await page.locator('[data-note=tempo]').inputValue(),'95');
    assert.match(await page.locator('[data-note=musicxml]').getAttribute('href'),/test-approved/);
    if (!await page.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await page.locator('.note-settings > summary').click();
    await page.locator('[data-note=pickup]').selectOption('note');
    await page.waitForFunction(()=>!document.querySelector('[data-note=pickup]').disabled);
    await page.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>Math.abs(window.noteSources[0].rate-2**(1/12))<1e-6),'Corrected G4 is played from the F#4 sample.');
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    await page.locator('[data-note=seek]').evaluate(n=>{n.value='6.5';n.dispatchEvent(new Event('input'));});
    assert.equal(await page.locator('[data-note=notation] [data-beat]').getAttribute('data-beat'),'6.5');
    if(process.env.FOLKEDANS_SCREENSHOT)await page.screenshot({path:process.env.FOLKEDANS_SCREENSHOT.replace('.png','-side.png'),fullPage:true});
    publicSummary={up:3,down:1,tempos:[80,90],tempo_count:2};
    await page.reload();
    await page.locator('[data-note=summary-tempo]').filter({hasText:'80 og 90 slag/min.'}).waitFor();
    assert.match(await page.locator('[data-note=summary-tempo]').textContent(),/2 røyster kvar/);
    publicSummary={up:0,down:0,tempos:[],tempo_count:0};
    await page.reload();
    await page.locator('[data-note=summary-tempo]').filter({hasText:'Ingen har føreslått tempo enno.'}).waitFor();
    summaryUnavailable=true;
    await page.reload();
    await page.locator('[data-note=summary-status]').filter({hasText:'ikkje tilgjengelege'}).waitFor();
    assert.equal(await page.locator('[data-note=summary-body]').isHidden(),true);
    summaryUnavailable=false;
    // Editorial drafts use the exact same player but must never fetch the active public revision.
    await page.goto('https://local.test/melodi/falkvord-lommannsson/');
    await page.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    const previewXml=fs.readFileSync(path.join(root,'melodi/data/falkvord-lommannsson.musicxml'),'utf8').replace('<step>A</step>','<step>B</step>');
    await page.evaluate(xml=>{
      document.querySelector('[data-note-song]').removeAttribute('data-note-song');
      const host=document.createElement('div');host.className='note-player';document.body.replaceChildren(host);
      const group=structuredClone(window.DANSEMELODIAR[0]);group.preview=true;group.tracks=[{...group.tracks[0],preview_xml:xml}];
      window.noteSources=[];window.danseMelodiPlayer.mount(host,group);
    },previewXml);
    await page.locator('[data-note=status]').filter({hasText:'Klar til avspeling.'}).waitFor();
    assert.equal(await page.locator('[data-note=tempo]').inputValue(),String(groups[0].tracks[0].tempo),'Draft retains its own preview settings.');
    assert.equal(await page.locator('.note-feedback').isHidden(),true);
    assert.equal(await page.locator('.note-feedback-summary').isHidden(),true);
    await page.evaluate(()=>{
      window.sessionFailures=0;
      Object.defineProperty(navigator,'audioSession',{configurable:true,value:{set type(value){window.sessionFailures++;throw new DOMException('Synthetic unsupported session','NotSupportedError')}}});
    });
    if (!await page.locator('.note-settings').getAttribute('open').then(v=>v!==null)) await page.locator('.note-settings > summary').click();
    await page.locator('[data-note=pickup]').selectOption('note');
    await page.waitForFunction(()=>!document.querySelector('[data-note=pickup]').disabled);
    await page.getByRole('button',{name:'Spel melodi',exact:true}).click();
    await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>Math.abs(window.noteSources[0].rate-2**(-1/12))<1e-6),'Draft B4 is played, instead of the approved public G4.');
    assert.ok(await page.evaluate(()=>window.sessionFailures>0),'A rejected session change still permits real piano playback.');
    assert.deepEqual(errors,[]);
    console.log('OK: versjonsbundne tilbakemeldingar med nytt forsøk, godkjend XML styrer lyd/markør, standardtempo, pause/stopp, tempo, slutt, gjentaking, feilhenting med nytt forsøk, tom kolonne, modal/tastatur, Horpa-variantar, mobil og ingen alvorlege axe-funn.');
  }finally{await browser.close();}
})().catch(error=>{
  console.error(error);
  if(process.env.GITHUB_ACTIONS){
    const message=String(error.stack||error).replaceAll('%','%25').replaceAll('\r','%0D').replaceAll('\n','%0A');
    console.error('::error file=testar/melodi-nettlesar.cjs::'+message);
  }
  process.exitCode=1;
});
