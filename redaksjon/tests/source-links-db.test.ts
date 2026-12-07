import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import repairs from "../data/migrations/20261207-source-link-series-repairs.json" with { type: "json" };
import seed from "../data/kjeldekoplingar.json" with { type: "json" };
test("Kjeldekoplingar: migrering, importvern, fagtilgang, retting, samtidige endringar og offentleg utval", async () => {
  const engine = new PGlite();
  const transaction = async (work: any) =>
    engine.transaction(async (db: any) => {
      await db.exec("SET LOCAL search_path TO redaksjon,public");
      return work({
        query: async (sql: string, values?: unknown[]) => {
          const r = await db.query(sql, values);
          return { ...r, rowCount: r.affectedRows };
        },
      });
    });
  mock.module("../lib/db.ts", {
    namedExports: {
      transaction,
      rows: async (sql: string, values?: unknown[]) =>
        transaction(async (db: any) => (await db.query(sql, values)).rows),
      configured: () => true,
    },
  });
  const {
    saveSourceLink,
    publicSourceLinks,
    sourceUrl,
    sourceLinkRecords,
    sourceLinkHistory,
  } = await import("../lib/source-links.ts");
  const { seedSourceLinks } = await import("../lib/source-link-seed.ts");
  try {
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    await engine.exec(schema);
    await engine.exec(schema);
    await engine.exec(
      `INSERT INTO redaksjon.editors(email,name,role,domains,can_publish,sites) VALUES ('publisher@test.invalid','Test','editor',ARRAY['source'],true,ARRAY['balladearkivet']),('editor@test.invalid','Test','editor',ARRAY['source'],false,ARRAY['balladearkivet']),('other@test.invalid','Test','admin',ARRAY['source'],true,ARRAY['folkedans']); INSERT INTO redaksjon.records(id,title,url,metadata) VALUES('A054:0633','Liti Kjersti','/ballade/liti_kjersti_og_bergekongen/oppskrift6/','{"bin":"0633","tsb":"A054","singer":"Bendik Felland","reference":"NFS S. Bugge a, s. 214ff"}');`,
    );
    await transaction(seedSourceLinks);
    const original = (await sourceLinkRecords("0633", "linked", "", 1))
      .records[0].links[0];
    assert.ok(original);
    assert.equal((await publicSourceLinks("0633"))[0].reviewed, false);
    const input = {
      id: original.id,
      record_id: "A054:0633",
      version: 1,
      url: "https://samla.no/viewer/image/dfbedf4f-55c3-4f63-b060-4e1f95f265fc/222/",
      scope: "page",
      status: "approved",
      note: "Held fram på neste side.",
    };
    await assert.rejects(
      () => saveSourceLink("other@test.invalid", input),
      /tilgang/,
    );
    await assert.rejects(
      () => saveSourceLink("editor@test.invalid", input),
      /publiseringsrett/,
    );
    await saveSourceLink("publisher@test.invalid", input);
    assert.equal((await publicSourceLinks("0633"))[0].url, input.url);
    await assert.rejects(
      () => saveSourceLink("publisher@test.invalid", input),
      /Last sida/,
    );
    await transaction(seedSourceLinks);
    assert.equal((await publicSourceLinks("0633"))[0].note, input.note);
    await assert.rejects(
      () =>
        saveSourceLink("editor@test.invalid", {
          ...input,
          version: 2,
          status: "suggested",
        }),
      /publiseringsrett/,
    );
    await saveSourceLink("publisher@test.invalid", {
      ...input,
      version: 2,
      status: "rejected",
    });
    assert.deepEqual(await publicSourceLinks("0633"), []);
    const manual = {
      ...input,
      id: "",
      version: 0,
      url: "https://media.digitalarkivet.no/view/219880/3",
      status: "suggested",
    };
    await saveSourceLink("editor@test.invalid", manual);
    await assert.rejects(
      () => saveSourceLink("editor@test.invalid", manual),
      /alt lagra/,
    );
    assert.equal(
      (await sourceLinkRecords("Bendik", "all", "Digitalarkivet", 1)).count,
      1,
    );
    assert.equal((await sourceLinkRecords("", "unlinked", "", 1)).count, 0);
    assert.equal((await sourceLinkHistory("A054:0633")).length, 3);
    for (const url of [
      "javascript:alert(1)",
      "http://samla.no/viewer/image/a/1/",
      "https://samla.no.evil.invalid/viewer/image/a/1/",
      "https://samla.no@evil.invalid/viewer/image/a/1/",
      "https://media.digitalarkivet.no/db/browse",
      "https://samla.no/viewer/search/",
      "https://samla.no:123/viewer/image/a/1/",
    ])
      assert.throws(() => sourceUrl(url));
    assert.equal(
      sourceUrl("https://samla.no/viewer/piresolver?id=EFA_Hannaas_396")
        .provider,
      "SAMLA",
    );
    const wrong = repairs[0],
      correct = seed.links.find(
        (x) =>
          x.record_id === wrong.record_id && x.provider === "Digitalarkivet",
      )!;
    await engine.query(
      "INSERT INTO redaksjon.records(id,title,url,metadata) VALUES($1,'Syntetisk seriekontroll','/test-series/',$2)",
      [wrong.record_id, JSON.stringify({ bin: correct.bin })],
    );
    await engine.query(
      "INSERT INTO redaksjon.source_links(id,record_id,provider,url,scope,status) VALUES($1,$2,'Digitalarkivet',$3,'manuscript','suggested')",
      [wrong.id, wrong.record_id, wrong.url],
    );
    await transaction(seedSourceLinks);
    assert.equal(
      (
        await engine.query(
          "SELECT id FROM redaksjon.source_links WHERE id=$1",
          [wrong.id],
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (
        await engine.query<{ url: string }>(
          "SELECT url FROM redaksjon.source_links WHERE id=$1",
          [correct.id],
        )
      ).rows[0].url,
      correct.url,
    );
    assert.equal(
      (await sourceLinkHistory(wrong.record_id))[0].name,
      "Automatisk innhenting",
    );
    // Ei redaksjonell lagring på den same gamle koplinga er verna.
    await engine.query(
      "INSERT INTO redaksjon.source_links(id,record_id,provider,url,scope,status,version) VALUES($1,$2,'Digitalarkivet',$3,'manuscript','suggested',2)",
      [wrong.id, wrong.record_id, wrong.url],
    );
    await transaction(seedSourceLinks);
    assert.equal(
      (
        await engine.query<{ version: number }>(
          "SELECT version FROM redaksjon.source_links WHERE id=$1",
          [wrong.id],
        )
      ).rows[0].version,
      2,
    );
  } finally {
    await engine.close();
  }
});
