// Kontroller den lokale spelaren; ingen førespurnader til redaksjonsdatabasen.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = "/private/tmp/dansevisur-vising";
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.FOLKEDANS_BROWSER,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 950 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "dansevisur.local") return route.abort();
      let file = path.join(root, decodeURIComponent(url.pathname));
      if (fs.existsSync(file) && fs.statSync(file).isDirectory())
        file = path.join(file, "index.html");
      return fs.existsSync(file)
        ? route.fulfill({ path: file })
        : route.fulfill({ status: 404, body: "" });
    });
    const selected = new Set(process.argv.slice(2));
    const groups = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "../notar/utkast/norske-dansevisur/provelytting.json"),
        "utf8",
      ),
    ).filter((g) => !selected.size || selected.has(g.id));
    assert(groups.length > 0, "Ingen valde avskrifter");
    for (const group of groups) {
      await page.goto(`http://dansevisur.local/melodi/${group.id}/`);
      await page.waitForFunction(() =>
        document.querySelector(".note-player svg"),
      );
      const result = await page.evaluate(async (xml) => {
        const lib = window.folkedansNotar;
        const score = lib.readMusicXml(xml, 80, 1);
        return {
          events: score.song.events.length,
          beats: score.song.duration,
          svg: document.querySelectorAll(".note-player svg").length,
          error:
            document.querySelector('[data-note="status"]')?.textContent || "",
        };
      }, group.tracks[0].preview_xml);
      assert(
        result.events > 0 && result.beats > 0 && result.svg > 0,
        JSON.stringify(result),
      );
      assert(!(await page.locator("main").innerText()).includes("undefined"));
      assert.equal(await page.locator(".note-feedback").isVisible(), false);
      console.log(
        group.id,
        result.events,
        "hendingar,",
        result.beats,
        "firedelar",
      );
    }
    await page.locator('[data-note="play"]').click();
    await page.waitForFunction(
      () => Number(document.querySelector('[data-note="seek"]').value) > 0,
      { timeout: 15000 },
    );
    await page.locator('[data-note="stop"]').click();
    console.log(
      "Avspelingsposisjonen flytta seg; stopp fungerte. Dette er ikkje ein høyrselstest.",
    );
    await page.goto("http://dansevisur.local/melodi/nd-aasmund-fraegdegjaevar/");
    await page.waitForFunction(() =>
      document.querySelector(".note-player svg"),
    );
    await page.screenshot({
      path: "/private/tmp/dansevisur-utkast-desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= 390),
      "Mobilvisinga rullar vassrett",
    );
    await page.screenshot({
      path: "/private/tmp/dansevisur-utkast-mobil.png",
      fullPage: true,
    });
    assert.deepEqual(errors, []);
    console.log(
      "Kontrollerte",
      groups.length,
      "avskrifter, noteteikning og mobilvising.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
