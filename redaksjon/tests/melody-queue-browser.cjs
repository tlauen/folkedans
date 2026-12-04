const assert = require("node:assert/strict");
const { chromium } = require("playwright");
module.exports = async ({ base, fixtures }) => {
  assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.FOLKEDANS_BROWSER
      ? { executablePath: process.env.FOLKEDANS_BROWSER }
      : {}),
  });
  try {
    const context = async (who) => {
      const c = await browser.newContext({
        viewport: { width: 1280, height: 950 },
      });
      await c.addCookies([
        {
          name: "__Secure-neon-auth.session_token",
          value: who.token,
          domain: new URL(base).hostname,
          path: "/",
          secure: true,
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
      return c;
    };
    const c = await context(fixtures.dance),
      page = await c.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/folkedans/framlegg");
    await page
      .getByRole("heading", { name: "Framlegg til folkedans.net", exact: true })
      .waitFor();
    const item = page
      .locator("article")
      .filter({ hasText: "Syntetisk kømelding om skandering" });
    await item.getByText("Skandering · vers 2", { exact: true }).waitFor();
    await item.locator('select[name="status"]').selectOption("resolved");
    await item
      .getByLabel("Redaksjonsnotat")
      .fill("Syntetisk kømelding er handsama");
    await item.getByRole("button", { name: "Lagre vurdering" }).click();
    await page.waitForURL("**/folkedans/framlegg?lagra=1");
    assert.equal(
      await page
        .getByText("Syntetisk kømelding om skandering", { exact: true })
        .count(),
      0,
    );
    await page.goto(base + "/folkedans/historikk");
    await page
      .getByRole("heading", {
        name: "Historikk for folkedans.net",
        exact: true,
      })
      .waitFor();
    await page
      .getByText("Syntetisk kømelding er handsama", { exact: true })
      .waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: "/private/tmp/folkedans-historikk-mobil.png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.goto(base + "/folkedans/framlegg");
    await page.screenshot({
      path: "/private/tmp/folkedans-framlegg-mobil.png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const archive = await context(fixtures.archive),
      a = await archive.newPage();
    for (const path of ["/folkedans/framlegg", "/folkedans/historikk"]) {
      await a.goto(base + path);
      await a.waitForURL("**/ingen-tilgang");
    }
    await a.goto(base + "/historikk");
    await a
      .getByRole("heading", {
        name: "Historikk for Balladearkivet",
        exact: true,
      })
      .waitFor();
    assert.equal(
      await a
        .getByText("Syntetisk kømelding er handsama", { exact: true })
        .count(),
      0,
    );
    assert.equal(
      await a.locator('.sidebar a[href="/folkedans/historikk"]').count(),
      0,
    );
    assert.deepEqual(errors, []);
    console.log(
      "OK nettlesar: handsaming frå kø, separat historikk, tilgangskontroll og mobil.",
    );
  } finally {
    await browser.close();
  }
};
