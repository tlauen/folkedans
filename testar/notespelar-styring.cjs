const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({headless:true, ...(process.env.FOLKEDANS_BROWSER ? {executablePath:process.env.FOLKEDANS_BROWSER} : {})});
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.join(root, decodeURIComponent(url.pathname));
      if (url.hostname !== 'local.test') return route.fulfill({status:503, body:''});
      return route.fulfill({path: fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file});
    });
    await page.goto('https://local.test/melodi/falkvord-lommannsson/');
    await page.waitForFunction(() => document.querySelector('[data-note=play]')?.disabled === false);
    const player = page.locator('[data-note-song]');
    await player.focus();
    await page.keyboard.press('ArrowRight');
    assert(Number(await page.locator('[data-note=seek]').inputValue()) > 0);
    await page.keyboard.press('Home');
    assert.equal(Number(await page.locator('[data-note=seek]').inputValue()), 0);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => document.querySelector('[data-note=play]').textContent === 'Pause');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('[data-note=status]').textContent(), 'På pause.');
    const note = page.locator('[data-note-start]').nth(8);
    const beat = Number(await note.getAttribute('data-note-start'));
    await note.click();
    await page.waitForFunction(() => document.querySelector('[data-note=play]').textContent === 'Pause');
    assert(Math.abs(Number(await page.locator('[data-note=seek]').inputValue()) - beat) < 1);
    await page.keyboard.press('Space');
    const tempo = page.locator('[data-note=tempo-value]');
    await tempo.focus();
    const before = await page.locator('[data-note=seek]').inputValue();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('[data-note=seek]').inputValue(), before);
    console.log('Noteklikk, spel/pause, notehopp, Home og skjema utan snarvegar: OK');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
