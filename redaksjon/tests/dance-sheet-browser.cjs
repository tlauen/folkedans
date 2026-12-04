const assert = require("node:assert/strict");
const { chromium } = require("playwright");
module.exports = async ({ base, fixtures }) => {
  assert(new URL(base).hostname === "localhost");
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.FOLKEDANS_BROWSER,
  });
  try {
    const c = await browser.newContext({
      viewport: { width: 1280, height: 950 },
    });
    await c.addCookies([
      {
        name: "__Secure-neon-auth.session_token",
        value: fixtures.dance.token,
        domain: "localhost",
        path: "/",
        secure: true,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const p = await c.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/folkedans/lister?kategori=turdans");
    const cell = (r, c) => p.locator(`[data-cell="${r}:${c}"]`);
    await cell(0, 0).waitFor();
    const original = await cell(0, 0).inputValue();
    await cell(0, 1).focus();
    await p.keyboard.press("Tab");
    await cell(0, 2).evaluate((n) => {
      if (document.activeElement !== n)
        throw Error("Tab did not move to the next cell");
    });
    await p.keyboard.press("Shift+Tab");
    await p.keyboard.press("Enter");
    await cell(1, 1).evaluate((n) => {
      if (document.activeElement !== n) throw Error("Enter did not move down");
    });
    await p.keyboard.press("Shift+Enter");
    await cell(0, 1).evaluate((n) => {
      const data = new DataTransfer();
      data.setData("text/plain", "TEST\t901\nTEST\t902");
      n.dispatchEvent(
        new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        }),
      );
    });
    assert.equal(await cell(0, 1).inputValue(), "TEST");
    assert.equal(await cell(1, 2).inputValue(), "902");
    await cell(0, 0).fill("");
    await p.locator(".sheet-reason input").fill("Syntetisk celleredigering");
    await p
      .getByRole("button", { name: /Send endringar til vurdering/ })
      .click();
    await p
      .getByRole("status")
      .filter({ hasText: "1 av 2 rader er sende" })
      .waitFor();
    await p.getByRole("alert").filter({ hasText: "Oppgi eit namn" }).waitFor();
    await cell(0, 0).fill(original);
    await p
      .getByRole("button", { name: /Send endringar til vurdering/ })
      .click();
    await p
      .getByRole("status")
      .filter({ hasText: "1 av 1 rad er send" })
      .waitFor();
    await p
      .getByRole("button", { name: "Legg til rad i tabellen", exact: true })
      .click();
    const row = p.locator("[data-dance-row]").last();
    await row.locator("textarea").nth(0).fill("Syntetisk tabellrad");
    await row.locator("textarea").nth(1).fill("TEST");
    await p
      .getByRole("button", { name: /Send endringar til vurdering/ })
      .click();
    await p
      .getByRole("status")
      .filter({ hasText: "1 av 1 rad er send" })
      .waitFor();
    assert(await row.locator("textarea").first().isDisabled());
    const publicData = await (
      await p.request.get(base + "/api/folkedans/snapshot")
    ).json();
    assert(!publicData.rows.some((r) => r.data.Namn === "Syntetisk tabellrad"));
    await p.goto(base + "/folkedans/framlegg");
    assert.equal(
      await p
        .locator("article")
        .filter({ hasText: "Syntetisk celleredigering" })
        .count(),
      3,
    );
    await p.goto(base + "/folkedans/lister?kategori=turdans");
    await cell(0, 2).fill("999");
    await p.getByRole("button", { name: "Neste side →", exact: true }).click();
    await p.getByRole("button", { name: "← Førre side", exact: true }).click();
    assert.equal(await cell(0, 2).inputValue(), "999");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator(".dance-sheet-wrap").scrollIntoViewIfNeeded();
    await p.screenshot({ path: "/private/tmp/dance-sheet-390.png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1280, height: 950 });
    await p.screenshot({ path: "/private/tmp/dance-sheet-1280.png" });
    let warned = false;
    p.once("dialog", async (d) => {
      warned = true;
      await d.accept();
    });
    await p.reload();
    assert(warned, "Unsaved edits must trigger a browser warning");
    assert.deepEqual(errors, []);
    console.log(
      "OK rekneark: Tab/Enter, innliming, feil per rad, nye rader, framlegg, sideskift, varsel og mobil.",
    );
  } finally {
    await browser.close();
  }
};
