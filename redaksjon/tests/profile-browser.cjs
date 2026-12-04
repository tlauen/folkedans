const assert = require("node:assert/strict");
const { chromium } = require("playwright");
module.exports = async function profileBrowser({ base, fixtures }) {
  assert(
    ["127.0.0.1", "localhost"].includes(new URL(base).hostname),
    "This test may only target a local test application",
  );
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.FOLKEDANS_BROWSER
      ? { executablePath: process.env.FOLKEDANS_BROWSER }
      : {}),
  });
  const contextFor = async (who) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 950 },
    });
    await context.addCookies([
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
    await context.route("https://fonts.googleapis.com/**", (route) =>
      route.abort(),
    );
    return context;
  };
  try {
    const dance = await contextFor(fixtures.dance),
      old = await contextFor(fixtures.dance),
      archive = await contextFor(fixtures.archive),
      both = await contextFor(fixtures.both),
      admin = await contextFor(fixtures.admin);
    const page = await dance.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (process.env.PROFILE_TEST_DEBUG)
      page.on("response", async (response) => {
        const path = new URL(response.url()).pathname;
        if (path.startsWith("/api/auth/") || path.startsWith("/api/profile/")) {
          let error = "";
          try {
            const body = await response.json();
            error = body.error?.message || body.error || "";
          } catch {}
          console.log("Test-API:", response.status(), path, error);
        }
      });
    await page.goto(base + "/profil");
    await page
      .getByRole("heading", { name: "Min profil", exact: true })
      .waitFor();
    assert.equal(await page.locator('.sidebar a[href="/framlegg"]').count(), 0);
    assert.equal(await page.locator('.sidebar a[href="/melodiar"]').count(), 1);
    await page.goto(base + "/framlegg");
    await page.waitForURL("**/ingen-tilgang");
    const archived = await archive.newPage();
    await archived.goto(base + "/melodiar");
    await archived.waitForURL("**/ingen-tilgang");
    await archived.goto(base + "/profil");
    assert.equal(
      await archived.locator('.sidebar a[href="/melodiar"]').count(),
      0,
    );
    const overview = await both.newPage();
    await overview.goto(base + "/oversikt");
    assert.equal(
      await overview
        .getByRole("link", {
          name: "Opne redaksjonen for folkedans.net",
          exact: true,
        })
        .count(),
      1,
    );
    assert.equal(
      await overview
        .getByRole("link", {
          name: "Opne redaksjonen for Balladearkivet",
          exact: true,
        })
        .count(),
      1,
    );
    await overview.screenshot({
      path: "/tmp/redaksjon-to-omrade.png",
      fullPage: true,
    });
    await page.goto(base + "/profil");
    await page
      .getByLabel("Namnet ditt", { exact: true })
      .fill("Endra dansenamn");
    await page.getByRole("button", { name: "Lagre namn", exact: true }).click();
    await page.waitForURL("**/profil?lagra=1");
    assert.equal(
      await page.locator(".profile strong").textContent(),
      "Endra dansenamn",
    );
    const newEmail = "new-" + fixtures.dance.email;
    await page.getByLabel("Ny e-postadresse", { exact: true }).fill(newEmail);
    await page
      .getByRole("button", { name: "Send stadfestingskode", exact: true })
      .click();
    await page
      .waitForURL("**/epostbyte?sendt=1", { timeout: 10000 })
      .catch(async (error) => {
        console.error("Profiltest-stad:", page.url());
        console.error(
          "Profiltest-feil:",
          await page.getByRole("alert").allTextContents(),
        );
        await page.screenshot({ path: "/tmp/redaksjon-profil-testfeil.png" });
        throw error;
      });
    await page.getByLabel("Eingongskode", { exact: true }).fill("000000");
    await page
      .getByRole("button", { name: "Stadfest ny adresse", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "ugyldig" })
      .waitFor({ timeout: 10000 })
      .catch(async (error) => {
        console.error("OTP-teststad:", page.url());
        console.error(
          "OTP-testfeil:",
          await page.getByRole("alert").allTextContents(),
        );
        await page.screenshot({ path: "/tmp/redaksjon-otp-testfeil.png" });
        throw error;
      });
    let completionAttempts = 0;
    await page.route("**/api/profile/email/complete", async (route) => {
      completionAttempts++;
      if (completionAttempts === 1)
        return route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: "Syntetisk nettverksfeil. Prøv igjen.",
          }),
        });
      return route.continue();
    });
    await page.getByLabel("Eingongskode", { exact: true }).fill("246810");
    await page
      .getByRole("button", { name: "Stadfest ny adresse", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Syntetisk nettverksfeil" })
      .waitFor();
    // Reload after authentication changed but before the editorial mapping moved.
    await page.reload();
    await page
      .getByRole("button", { name: "Fullfør e-postbytet", exact: true })
      .click();
    await page.waitForURL("**/profil?epost=1");
    assert.equal(
      await page.locator(".profile strong").textContent(),
      "Endra dansenamn",
    );
    assert(
      (await page.locator("main.workspace").textContent()).includes(newEmail),
    );
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 950 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
        "Profile must fit the viewport",
      );
      await page.screenshot({
        path: `/tmp/redaksjon-min-profil-${width}.png`,
        fullPage: true,
      });
    }
    const prior = await old.newPage();
    await prior.goto(base + "/profil");
    await prior.waitForURL("**/logg-inn");
    assert.equal(
      await prior
        .getByRole("heading", { name: "Logg inn i redaksjonen" })
        .count(),
      1,
    );
    // A grant and a revocation affect an existing session immediately.
    const management = await admin.newPage();
    await management.goto(base + "/redaktorar?id=" + fixtures.dance.id);
    await management
      .getByRole("checkbox", { name: "Balladearkivet", exact: true })
      .check();
    await management
      .getByRole("checkbox", { name: "Kjelder", exact: true })
      .check();
    await management
      .getByRole("button", { name: "Lagre tilgang", exact: true })
      .click();
    await management.waitForURL("**/redaktorar?lagra=1");
    await page.goto(base + "/oversikt");
    assert.equal(await page.locator('.sidebar a[href="/framlegg"]').count(), 1);
    await management.goto(base + "/redaktorar?id=" + fixtures.dance.id);
    await management
      .getByRole("checkbox", { name: "Balladearkivet", exact: true })
      .uncheck();
    await management
      .getByRole("button", { name: "Lagre tilgang", exact: true })
      .click();
    await management.waitForURL("**/redaktorar?lagra=1");
    await page.goto(base + "/framlegg");
    await page.waitForURL("**/ingen-tilgang");
    assert.deepEqual(errors, []);
    console.log(
      "OK nettlesar: skilde redaksjonar, namn, e-post med kode, nettverksretry, gammal sesjon, rettsendringar og mobil.",
    );
    return { newEmail };
  } finally {
    await browser.close();
  }
};
