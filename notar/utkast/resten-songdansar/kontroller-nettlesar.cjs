// Køyr medan den lokale førehandsvisinga er tent på port 8766.
// CHROMIUM_EXECUTABLE kan peike på ein installert Chromium.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, 'songdansar.json'), 'utf8'));
const withInnerPickup = source.tracks.filter(track => track.optional_inner_notes?.length && !track.uncertainties.length);

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const snapshots = '/private/tmp/songdansar-resten/nettlesar';
  fs.mkdirSync(snapshots, { recursive: true });
  await page.goto('http://127.0.0.1:8766/');
  let urls = await page.locator('ul:not(.unresolved) > li > a').evaluateAll(nodes => nodes.map(node => node.href));
  if (process.env.CHECK_OPTIONALS_ONLY) {
    const groups = new Set(withInnerPickup.map(track => track.group_id));
    urls = urls.filter(url => groups.has(url.split('/').filter(Boolean).pop()));
  }
  let variants = 0, optionalTracks = 0;
  for (const url of urls) {
    await page.goto(url);
    await page.waitForFunction(() => document.querySelector('[data-note="play"]')?.disabled === false);
    const ids = await page.locator('[data-note="variant"] option').evaluateAll(nodes => nodes.map(node => node.value));
    for (const id of ids) {
      await page.locator('[data-note="variant"]').selectOption(id, { force: true });
      await page.waitForFunction(() => !document.querySelector('[data-note="play"]').disabled);
      const check = await page.evaluate(id => {
        const track = window.danseMelodiar.groups[0].tracks.find(track => track.id === id);
        const lib = window.folkedansNotar;
        const parsed = lib.readMusicXml(track.preview_xml, track.tempo, track.beat_unit);
        const title = new DOMParser().parseFromString(track.preview_xml, 'application/xml').querySelector('work-title').textContent;
        const config = window.songdansUtkastOptionals[title];
        let optional = false;
        if (config) {
          const silent = lib.withSilentPickup(track.preview_xml);
          const original = new DOMParser().parseFromString(track.preview_xml, 'application/xml');
          const muted = new DOMParser().parseFromString(silent, 'application/xml');
          const bars = muted.getElementsByTagName('measure');
          for (const [m, n] of config.notes) {
            if (!bars[m + (config.initial ? 1 : 0)].getElementsByTagName('note')[n].querySelector('rest')) throw Error('Indre opptakt er ikkje stille: ' + id);
          }
          if (!config.initial) {
            const before = [...original.getElementsByTagName('measure')[0].querySelectorAll('pitch')].map(n => n.textContent);
            const after = [...bars[0].querySelectorAll('pitch')].map(n => n.textContent);
            if (JSON.stringify(before) !== JSON.stringify(after)) throw Error('Sunget byrjing vart endra: ' + id);
          }
          if (document.querySelector('[data-note="pickup-label"]').hidden) throw Error('Opptaktsvalet manglar: ' + id);
          if (lib.readMusicXml(silent, track.tempo, track.beat_unit).song.duration !== parsed.song.duration) throw Error('Stillevalet endrar tida: ' + id);
          optional = true;
        }
        const late = parsed.song.events.find(n => n.midi !== null && n.start > parsed.song.duration * .75) || parsed.song.events.findLast(n => n.midi !== null);
        const seek = document.querySelector('[data-note="seek"]');
        seek.value = late.start + Math.min(.01, late.duration / 2);
        seek.dispatchEvent(new Event('input', { bubbles: true }));
        return { optional, notes: parsed.song.events.length };
      }, id);
      await page.waitForFunction(() => !!document.querySelector('.note-position-marker:not([hidden])'));
      assert.ok(await page.locator('[data-current-note="true"]').count(), id + ' markør');
      if (check.optional) optionalTracks++;
      variants++;
    }
    await page.locator('.note-original summary').click();
    await page.waitForFunction(() => [...document.querySelectorAll('[data-note="scores"] img')].every(image => image.complete && image.naturalWidth > 0));
    assert.ok(await page.locator('[data-note="scores"] img').count(), url + ' originalnotar');
    await page.locator('.note-original summary').click();
    await page.screenshot({ path: path.join(snapshots, url.split('/').filter(Boolean).pop() + '.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, url + ' breidde');
    await page.setViewportSize({ width: 1400, height: 1000 });
    console.log('OK', url);
  }
  await page.goto('http://127.0.0.1:8766/melodi/bendik-og-arolilja/');
  await page.waitForFunction(() => !document.querySelector('[data-note="play"]').disabled);
  await page.locator('[data-note="play"]').click();
  await page.waitForTimeout(1000);
  assert.ok((await page.locator('[data-note="status"]').innerText()).includes('Spelar'));
  assert.deepEqual(errors, []);
  assert.equal(optionalTracks, withInnerPickup.length, 'Alle registrerte indre opptakter skal kontrollerast');
  console.log(`OK: ${urls.length} songspelarar, ${variants} variantar, ${optionalTracks} variantar med indre opptakter. Markør, originalnotar og mobilbreidde kontrollerte; avspelingsstart prøvd.`);
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
