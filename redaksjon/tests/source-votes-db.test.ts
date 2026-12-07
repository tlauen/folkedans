import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID, createHmac } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
test("Lesarrøyster: gjentaking, omval, versjonsbyte, avvising, tal og innsendingstak", async () => {
  const engine = new PGlite(),
    secret = process.env.NEON_AUTH_COOKIE_SECRET;
  process.env.NEON_AUTH_COOKIE_SECRET = "synthetic-source-votes-only";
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
  const { voteSourceLink } = await import("../lib/source-link-votes.ts");
  const { saveSourceLink, publicSourceLinks } =
    await import("../lib/source-links.ts");
  try {
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    await engine.exec(schema);
    await engine.exec(schema);
    await engine.exec(`INSERT INTO redaksjon.editors(email,name,role,sites) VALUES('admin@test.invalid','Test','admin',ARRAY['balladearkivet']);
   INSERT INTO redaksjon.records(id,title,url,metadata) VALUES('A054:0633','Test','/test/','{"bin":"0633"}');
   INSERT INTO redaksjon.source_links(id,record_id,provider,url,scope,status) VALUES('synthetic-link','A054:0633','SAMLA','https://samla.no/viewer/image/test/1/','page','suggested');`);
    const vote = {
      id: "synthetic-link",
      revision: 1,
      voter_id: randomUUID(),
      rating: "yes",
    };
    let r = await voteSourceLink(vote, "synthetic-network");
    assert.equal(r.up, 1);
    assert.equal(r.down, 0);
    r = await voteSourceLink(vote, "synthetic-network");
    assert.equal(r.up, 1);
    r = await voteSourceLink({ ...vote, rating: "no" }, "synthetic-network");
    assert.equal(r.up, 0);
    assert.equal(r.down, 1);
    r = await voteSourceLink(
      { ...vote, voter_id: randomUUID() },
      "synthetic-other-network",
    );
    assert.equal(r.up, 1);
    assert.equal(r.down, 1);
    let publicLink = (await publicSourceLinks("0633"))[0];
    assert.equal(publicLink.reviewed, false);
    assert.equal(publicLink.up, 1);
    assert.equal(publicLink.down, 1);
    const edit = {
      id: vote.id,
      record_id: "A054:0633",
      version: 1,
      url: publicLink.url,
      scope: "page",
      status: "approved",
      note: "Sjekka.",
    };
    await saveSourceLink("admin@test.invalid", edit);
    publicLink = (await publicSourceLinks("0633"))[0];
    assert.equal(publicLink.revision, 1);
    assert.equal(publicLink.up, 1);
    assert.equal(publicLink.reviewed, true);
    await saveSourceLink("admin@test.invalid", {
      ...edit,
      version: 2,
      url: "https://samla.no/viewer/image/test/2/",
    });
    publicLink = (await publicSourceLinks("0633"))[0];
    assert.equal(publicLink.revision, 2);
    assert.equal(publicLink.up, 0);
    assert.equal(publicLink.down, 0);
    await assert.rejects(
      () => voteSourceLink(vote, "synthetic-network"),
      /Lenkja er retta/,
    );
    await voteSourceLink({ ...vote, revision: 2 }, "synthetic-network");
    const bucket = Math.floor(Date.now() / 3600000);
    const key = createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET!)
      .update(`source-vote-rate:${Math.floor(bucket / 24)}:synthetic-network`)
      .digest("hex");
    await engine.query(
      "UPDATE redaksjon.rate_limits SET uses=240 WHERE key=$1 AND bucket=$2",
      [key, bucket],
    );
    await assert.rejects(
      () =>
        voteSourceLink(
          { ...vote, revision: 2, rating: "no" },
          "synthetic-network",
        ),
      /mange røyster/,
    );
    assert.equal(
      (await voteSourceLink({ ...vote, revision: 2 }, "synthetic-network")).up,
      1,
      "Nettverksretry lagar ikkje ei ny røyst eller ei ny avgrensing.",
    );
    await saveSourceLink("admin@test.invalid", {
      ...edit,
      version: 3,
      url: publicLink.url,
      status: "rejected",
    });
    assert.deepEqual(await publicSourceLinks("0633"), []);
    await assert.rejects(
      () => voteSourceLink({ ...vote, revision: 2 }, "synthetic-other-network"),
      /ikkje tilgjengeleg/,
    );
    await assert.rejects(
      () =>
        voteSourceLink(
          { ...vote, voter_id: "not-a-uuid" },
          "synthetic-network",
        ),
      /Kontroller/,
    );
    const stored = await engine.query<{ voter_hash: string }>(
      "SELECT voter_hash FROM redaksjon.source_link_votes",
    );
    assert(
      stored.rows.every(
        (x) =>
          x.voter_hash.length === 64 && !x.voter_hash.includes(vote.voter_id),
      ),
    );
  } finally {
    if (secret === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET;
    else process.env.NEON_AUTH_COOKIE_SECRET = secret;
    await engine.close();
  }
});
