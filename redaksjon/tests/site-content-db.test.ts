import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("Sideinnhald: tilgang, utkast, publisering, kjeldevern og private tilbakemeldingar", async () => {
  const engine = new PGlite();
  const transaction = async (work: any) =>
    engine.transaction(async (db) => {
      await db.exec("SET LOCAL search_path TO redaksjon,public");
      return work({
        query: async (sql: string, v: any[]) => {
          const result = await db.query(sql, v);
          return { ...result, rowCount: result.affectedRows };
        },
      });
    });
  mock.module("../lib/db.ts", {
    namedExports: {
      transaction,
      rows: async (sql: string, v: any[]) =>
        transaction(async (db: any) => (await db.query(sql, v)).rows),
      configured: () => true,
    },
  });
  const content = await import("../lib/site-content.ts");
  const query = (sql: string, v: any[] = []) =>
    transaction(async (db: any) => db.query(sql, v));
  try {
    assert.equal(
      content.cleanContent(
        '<p class="chorus other" onclick="alert(1)">Omkved</p>',
      ),
      '<p class="chorus">Omkved</p>',
    );
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    await engine.exec(schema);
    await engine.exec(schema);
    await query(
      `INSERT INTO editors(email,name,role,sites,can_publish_folkedans) VALUES('publisher@test.invalid','Utgivar','editor',ARRAY['folkedans'],true),('draft@test.invalid','Utkast','editor',ARRAY['folkedans'],false),('archive@test.invalid','Arkiv','admin',ARRAY['balladearkivet'],true)`,
    );
    const path = "/folkedanspedia/roland-og-magnus-kongjen/",
      block = content.contentPage(path)!.blocks[0];
    const input = {
      path,
      id: block.id,
      version: 0,
      html: "Rett tittel<script>alert(1)</script><img src=x onerror=alert(2)>",
      reason: "Syntetisk prøve",
      publish: false,
    };
    await assert.rejects(
      () => content.saveContent("archive@test.invalid", input),
      (e: any) => e.status === 403,
    );
    const draft = await content.saveContent("draft@test.invalid", input);
    assert.equal(draft.version, 1);
    assert.equal(draft.draft_html, "Rett tittel");
    assert.deepEqual(await content.publishedContent(path), []);
    await assert.rejects(
      () =>
        content.saveContent("draft@test.invalid", {
          ...input,
          version: 1,
          publish: true,
        }),
      (e: any) => e.status === 403,
    );
    await assert.rejects(
      () =>
        content.saveContent("publisher@test.invalid", {
          ...input,
          publish: true,
        }),
      (e: any) => e.status === 409,
    );
    await content.saveContent("publisher@test.invalid", {
      ...input,
      version: 1,
      publish: true,
    });
    assert.equal((await content.publishedContent(path))[0].html, "Rett tittel");
    assert.equal((await content.publishedContent(path))[0].version, 2);
    await content.saveContent("draft@test.invalid", {
      ...input,
      version: 2,
      html: "Utkast nummer to",
    });
    assert.equal((await content.publishedContent(path))[0].html, "Rett tittel");
    assert.equal((await content.publishedContent(path))[0].version, 2);
    const feedback = {
      submission_id: randomUUID(),
      path,
      target_id: block.id,
      comment: "Rett denne tittelen",
      contact_name: "Privat prøve",
      contact_email: "private@test.invalid",
      wants_credit: false,
    };
    const id = await content.createSiteFeedback(feedback, "synthetic");
    assert.equal(await content.createSiteFeedback(feedback, "synthetic"), id);
    assert.equal((await content.siteFeedback("folkedans", path)).length, 1);
    assert.doesNotMatch(
      JSON.stringify(await content.publishedContent(path)),
      /private@test|Privat prøve/,
    );
    await assert.rejects(
      () =>
        content.decideSiteFeedback("archive@test.invalid", id, "resolved", ""),
      (e: any) => e.status === 403,
    );
    await content.decideSiteFeedback(
      "draft@test.invalid",
      id,
      "resolved",
      "Følgd opp",
    );
    assert.equal(
      (await content.siteFeedback("folkedans", path))[0].status,
      "resolved",
    );
    await assert.rejects(() =>
      content.createSiteFeedback(
        {
          ...feedback,
          submission_id: randomUUID(),
          wants_credit: true,
          contact_name: "",
        },
        "synthetic",
      ),
    );
    await assert.rejects(() =>
      content.createSiteFeedback(
        { ...feedback, submission_id: randomUUID(), target_id: "unknown" },
        "synthetic",
      ),
    );
    for (let i = 0; i < 11; i++)
      await content.createSiteFeedback(
        { ...feedback, submission_id: randomUUID() },
        "synthetic",
      );
    await assert.rejects(
      () =>
        content.createSiteFeedback(
          { ...feedback, submission_id: randomUUID() },
          "synthetic",
        ),
      (e: any) => e.status === 429,
    );
    assert.equal(
      (await query("SELECT count(*)::int AS n FROM content_history")).rows[0].n,
      3,
    );
  } finally {
    mock.restoreAll();
    await engine.close();
  }
});
