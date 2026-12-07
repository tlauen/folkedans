import { test } from "node:test";
import assert from "node:assert/strict";
import { compileModule } from "./compile-module.ts";

test("Kjeldekoplingshandling kontrollerer innlogging og invaliderer offentleg cache berre etter lagring", async () => {
  const calls: string[] = [];
  const denied = compileModule(
    new URL("../app/source-link-actions.ts", import.meta.url),
    {
      "@/lib/auth": {
        requireEditor: async () => {
          throw Error("Ingen tilgang");
        },
      },
      "@/lib/source-links": {
        saveSourceLink: async () => {
          calls.push("save");
        },
      },
      "@/lib/store": { AppError: Error },
      "next/cache": { revalidatePath: () => {}, revalidateTag: () => {} },
      "next/navigation": { redirect: () => {} },
    },
  );
  await assert.rejects(
    () => denied.updateSourceLink(new FormData()),
    /Ingen tilgang/,
  );
  assert.equal(calls.length, 0);
  const action = compileModule(
    new URL("../app/source-link-actions.ts", import.meta.url),
    {
      "@/lib/auth": {
        requireEditor: async (site: string) => {
          assert.equal(site, "balladearkivet");
          return { email: "synthetic@test.invalid" };
        },
      },
      "@/lib/source-links": {
        saveSourceLink: async (email: string, input: any) => {
          assert.equal(email, "synthetic@test.invalid");
          assert.equal(input.version, 3);
          calls.push("save");
          return "0633";
        },
      },
      "@/lib/store": { AppError: Error },
      "next/cache": {
        revalidatePath: (p: string) => calls.push(p),
        revalidateTag: (tag: string) => calls.push(tag),
      },
      "next/navigation": {
        redirect: (p: string) => {
          calls.push(p);
        },
      },
    },
  );
  const form = new FormData();
  form.set("version", "3");
  await action.updateSourceLink(form);
  assert.deepEqual(calls, [
    "save",
    "public-source-links",
    "/kjeldekoplingar",
    "/kjeldekoplingar?status=all&q=0633&lagra=1",
  ]);
});

test("Offentleg kjelde-API validerer BIN og eksporterer berre offentlege felt", async () => {
  let reads = 0;
  const api = compileModule(
    new URL("../app/api/source-links/route.ts", import.meta.url),
    {
      "next/server": {
        ...(await import("next/server.js")),
        connection: async () => {},
      },
      "next/cache": { unstable_cache: (fn: any) => fn },
      "@/lib/source-links": {
        publicSourceLinks: async (bin: string) => {
          reads++;
          assert.equal(bin, "0633");
          return [
            {
              url: "https://samla.no/viewer/image/test/1/",
              provider: "SAMLA",
              scope: "page",
              note: "",
              reviewed: true,
            },
          ];
        },
      },
    },
  );
  const invalid = await api.GET(
    new Request("https://local.test/api/source-links?bin=garbage"),
  );
  assert.equal(invalid.status, 400);
  assert.equal(reads, 0);
  const ok = await api.GET(
    new Request("https://local.test/api/source-links?bin=0633&v=2"),
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(await ok.json(), {
    bin: "0633",
    links: [
      {
        url: "https://samla.no/viewer/image/test/1/",
        provider: "SAMLA",
        scope: "page",
        note: "", reviewed: true,
      },
    ],
  });
});

test("Gjennomgangssida viser kjeldegrunnlag, retting og manuell innlegging med rette fagrettar", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { writeFile } = await import("node:fs/promises");
  const domain = await import("../lib/domain.ts");
  const record = {
    id: "A054:0633",
    title: "Liti Kjersti og bergekongen",
    url: "/ballade/liti_kjersti_og_bergekongen/oppskrift6/",
    metadata: {
      bin: "0633",
      tsb: "A054",
      singer: "Bendik Felland",
      collector: "Sophus Bugge",
      reference: "NFS S. Bugge a, s. 214ff",
    },
    links: [
      {
        id: "test-source",
        record_id: "A054:0633",
        provider: "SAMLA",
        url: "https://samla.no/viewer/image/dfbedf4f-55c3-4f63-b060-4e1f95f265fc/218/",
        scope: "page",
        status: "suggested",
        evidence:
          "Arkivsignatur og katalogført sidetal samsvarar. Teksten er ikkje kontrollert linje for linje.",
        note: "",
        version: 1,
      },
    ],
  };
  let site = "";
  const page = compileModule(
    new URL("../app/(panel)/kjeldekoplingar/page.tsx", import.meta.url),
    {
      "@/lib/auth": {
        requireEditor: async (s: string) => {
          site = s;
          return {
            active: true,
            sites: ["balladearkivet"],
            role: "admin",
            domains: ["source"],
            can_publish: true,
          };
        },
      },
      "@/lib/domain": domain,
      "@/lib/source-links": {
        sourceLinkRecords: async () => ({
          records: [record],
          count: 1,
          page: 1,
          lastPage: 1,
          stats: [{ status: "suggested", n: "1" }],
        }),
        sourceLinkHistory: async () => [],
        sourceStatuses: {
          suggested: "Til gjennomgang",
          approved: "Godkjent",
          rejected: "Avvist",
        },
      },
      "@/app/source-link-actions": { updateSourceLink: async () => {} },
      "@/app/components": {
        PageTitle: ({ title, children }: any) =>
          createElement(
            "header",
            null,
            createElement("h1", null, title),
            children,
          ),
        Messages: () => null,
      },
    },
  );
  const element = await page.default({
    searchParams: Promise.resolve({ q: "0633" }),
  });
  const html = renderToStaticMarkup(element);
  assert.equal(site, "balladearkivet");
  assert.match(html, /Sjekka av redaksjonen/);
  assert.match(html, /Legg til kjeldekopling/);
  assert.match(html, /Kjeldetilvising i Balladearkivet/);
  assert.match(html, /name="version" value="1"/);
  if (process.env.SOURCE_LINK_SCREENSHOT === "1")
    await writeFile(
      "/tmp/ballade-editor-preview.html",
      '<!doctype html><html lang="nn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/redaksjon/app/globals.css"></head><body><main class="workspace">' +
        html +
        "</main></body></html>",
    );
});

test("Røystemottaket har CORS, avgrensa innhald og versjonsbundne røystetal", async () => {
  let saved = 0;
  const tags: string[] = [];
  const api = compileModule(
    new URL("../app/api/source-links/vote/route.ts", import.meta.url),
    {
      "next/server": await import("next/server.js"),
      "next/cache": { revalidateTag: (tag: string) => tags.push(tag) },
      "@/lib/source-link-votes": {
        voteSourceLink: async (input: any) => {
          saved++;
          assert.equal(input.revision, 1);
          return {
            id: input.id,
            revision: 1,
            rating: "yes",
            up: 1,
            down: 0,
            bin: "0633",
          };
        },
      },
      "@/lib/store": {
        AppError: class extends Error {
          status: number;
          constructor(message: string, status = 400) {
            super(message);
            this.status = status;
          }
        },
      },
    },
  );
  assert.equal(
    api.OPTIONS().headers.get("Access-Control-Allow-Methods"),
    "POST, OPTIONS",
  );
  let r = await api.POST(
    new Request("https://local.test/api/source-links/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "x".repeat(5000),
    }),
  );
  assert.equal(r.status, 413);
  assert.equal(saved, 0);
  r = await api.POST(
    new Request("https://local.test/api/source-links/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "test", revision: 1, rating: "yes" }),
    }),
  );
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), {
    id: "test",
    revision: 1,
    rating: "yes",
    up: 1,
    down: 0,
  });
  assert.deepEqual(tags, ["source-votes:0633"]);
});
