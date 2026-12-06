const assert = require("node:assert/strict");
const { chromium } = require("playwright");
module.exports = async ({ base, fixtures }) => {
  assert(new URL(base).hostname === "localhost");
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.FOLKEDANS_BROWSER,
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
          domain: "localhost",
          path: "/",
          secure: true,
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
      return c;
    };
    const c = await context(fixtures.dance),
      p = await c.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/folkedans/lister");
    await p
      .getByRole("heading", { name: "Songdans", exact: true, level: 2 })
      .waitFor();
    assert.deepEqual(
      await p
        .getByRole("navigation", { name: "Dansetypar" })
        .getByRole("link")
        .allTextContents(),
      [
        "Songdans",
        "Turdans",
        "Songleik",
        "Runddans",
        "Bygdedans",
        "1900-talsdans",
      ],
    );
    assert.equal(
      await p
        .locator("[data-dance-row]")
        .filter({ hasText: "Fandango frå Austlandet" })
        .count(),
      0,
    );
    await p
      .getByRole("navigation", { name: "Dansetypar" })
      .getByRole("link", { name: "Turdans", exact: true })
      .click();
    await p
      .getByRole("heading", { name: "Turdans", exact: true, level: 2 })
      .waitFor();
    for (const name of [
      "Songdans",
      "Turdans",
      "Songleik",
      "Runddans",
      "Bygdedans",
      "1900-talsdans",
    ]) {
      await p
        .getByRole("navigation", { name: "Dansetypar" })
        .getByRole("link", { name, exact: true })
        .click();
      await p.getByRole("heading", { name, exact: true, level: 2 }).waitFor();
      assert(
        await p
          .locator("[data-dance-row]")
          .evaluateAll(
            (rows, category) =>
              rows.every((row) => row.dataset.category === category),
            {
              Songdans: "songdans",
              Turdans: "turdans",
              Songleik: "songleik",
              Runddans: "runddans",
              Bygdedans: "bygdedans",
              "1900-talsdans": "dans1900",
            }[name],
          ),
      );
    }
    await p.goto(base + "/folkedans/lister?kategori=turdans&q=Fandango");
    await p
      .getByRole("heading", { name: "Lister for folkedans.net" })
      .waitFor();
    await p
      .getByRole("link", {
        name: "Opne rad: Fandango frå Austlandet",
        exact: true,
      })
      .click();
    await p
      .getByRole("heading", { name: "Fandango frå Austlandet", exact: true })
      .waitFor();
    const rowId = await p.locator("input[name=id]").first().inputValue();
    await p.locator("input[name=Sidetal]").fill("206");
    await p
      .locator("textarea[name=reason]")
      .fill("Syntetisk nettlesarretting av sidetal");
    await p.getByRole("button", { name: "Send framlegg", exact: true }).click();
    await p.waitForURL(
      (url) =>
        url.pathname === "/folkedans/lister" &&
        url.searchParams.get("lagra") === "1",
    );
    assert.equal(new URL(p.url()).searchParams.get("kategori"), "turdans");
    await p.goto(base + "/folkedans/framlegg");
    const proposal = p
      .locator("article")
      .filter({ hasText: "Syntetisk nettlesarretting av sidetal" });
    await proposal.locator("select[name=status]").selectOption("approved");
    await proposal
      .getByRole("button", { name: "Lagre avgjerd", exact: true })
      .click();
    await p.waitForURL("**/folkedans/framlegg?lagra=1");
    await p.goto(base + "/folkedans/lister/" + rowId);
    assert.equal(await p.locator("input[name=Sidetal]").inputValue(), "206");
    await p
      .getByRole("link", { name: "Last opp ein ny melodi til denne rada" })
      .click();
    await p.locator("input[name=title]").fill("Syntetisk prøveslått");
    await p
      .locator("input[name=source_label]")
      .fill("Syntetisk kjelde, side 1");
    await p.locator("input[name=contributor]").fill("Fiktiv bidragsytar");
    await p.locator("select[name=instrument]").selectOption("violin");
    await p
      .locator("textarea[name=reason]")
      .fill("Syntetisk test av opplasting og godkjenning.");
    await p.locator("input[name=file]").setInputFiles({
      name: "fandango.musicxml",
      mimeType: "application/xml",
      buffer: Buffer.from(fixtures.xml),
    });
    await p.getByRole("button", { name: "Last opp og prøvelytt" }).click();
    await p.waitForURL("**/melodiar/melodi-*?preview=*");
    await p
      .locator("[data-note=status]")
      .filter({ hasText: "Klar til avspeling." })
      .waitFor();
    assert.equal(
      await p.locator("[data-note=instrument]").inputValue(),
      "piano",
    );
    const id = new URL(p.url()).pathname.split("/").pop();
    let publicData = await (
      await p.request.get(base + "/api/folkedans/snapshot")
    ).json();
    assert(!publicData.tracks.some((t) => t.id === id));
    await p.locator("[data-note=play]").click();
    await p
      .locator("[data-note=status]")
      .filter({ hasText: "Spelar melodien." })
      .waitFor();
    await p.locator(".note-settings > summary").click();
    await p.locator("[data-note=instrument]").selectOption("piano");
    await p.locator(".note-settings > summary").click();
    await p
      .locator("[data-note=status]")
      .filter({ hasText: "Spelar melodien." })
      .waitFor();
    await p.locator("[data-note=stop]").click();
    await p.locator("input[name=listened]").check();
    await p
      .getByRole("button", {
        name: "Godkjenn og bruk denne versjonen",
        exact: true,
      })
      .click();
    await p.waitForURL("**?lagra=1");
    publicData = await (
      await p.request.get(base + "/api/folkedans/snapshot")
    ).json();
    assert(
      publicData.tracks.some(
        (t) => t.id === id && t.contributor === "Fiktiv bidragsytar",
      ),
    );
    assert(
      publicData.links.some((l) => l.row_id === rowId && l.group_id === id),
    );
    await p.goto(base + "/folkedans/historikk");
    await p
      .getByText(/^Listeframlegg godkjent/)
      .first()
      .waitFor();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.screenshot({
      path: "/private/tmp/dance-history-390.png",
      fullPage: true,
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.goto(base + "/folkedans/lister/" + rowId);
    await p.screenshot({
      path: "/private/tmp/dance-edit-390.png",
      fullPage: true,
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const a = await (await context(fixtures.archive)).newPage();
    for (const path of [
      "/folkedans/lister",
      "/folkedans/lister/ny",
      "/folkedans/lister/" + rowId,
      "/melodiar/ny",
    ]) {
      await a.goto(base + path);
      await a.waitForURL("**/ingen-tilgang");
    }
    assert.deepEqual(errors, []);
    console.log(
      "OK nettlesar: listeretting, vurdering, ny opplasting, fele/piano, godkjenning, privat utkast, historikk, mobil og tilgangsskilje.",
    );
  } finally {
    await browser.close();
  }
};
