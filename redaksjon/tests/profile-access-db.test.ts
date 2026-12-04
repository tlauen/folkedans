import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { seedMelodies } from "../lib/melody-seed.ts";
import { seedAdministrator } from "../lib/editor-seed.ts";
import {
  mayAccessSite,
  mayEdit,
  mayPublishMelodies,
  mayManageEditors,
} from "../lib/domain.ts";
test("Skilde redaksjonar og trygt profilbyte i isolert PostgreSQL", async () => {
  const engine = new PGlite();
  const query = (db: any) => async (sql: string, values?: unknown[]) => {
    const r = await db.query(sql, values);
    return { ...r, rowCount: r.affectedRows };
  };
  const transaction = async (work: any) =>
    engine.transaction(async (db) => {
      await db.exec("SET LOCAL search_path TO redaksjon,public");
      return work({ query: query(db) });
    });
  mock.module("../lib/db.ts", {
    namedExports: {
      transaction,
      rows: async (sql: string, values: unknown[]) =>
        transaction(async (db: any) => (await db.query(sql, values)).rows),
      configured: () => true,
    },
  });
  const store = await import("../lib/store.ts"),
    profile = await import("../lib/profile.ts"),
    melodies = await import("../lib/melodies.ts");
  const read = async (email: string) => (await store.editorFor(email))!;
  const forbidden = (e: any) => e instanceof store.AppError && e.status === 403;
  try {
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    await engine.exec(schema);
    await engine.exec(schema);
    const admin = randomUUID(),
      dance = randomUUID(),
      archive = randomUUID(),
      both = randomUUID(),
      scopedAdmin = randomUUID();
    await engine.query(
      `INSERT INTO redaksjon.editors(id,email,name,role,sites,domains,can_publish,can_publish_folkedans) VALUES
   ($1,'admin@test.invalid','Administrator','admin',ARRAY['folkedans','balladearkivet'],ARRAY['source'],true,true),
   ($2,'dance@test.invalid','Dans','editor',ARRAY['folkedans'],ARRAY['source'],true,true),
   ($3,'archive@test.invalid','Arkiv','editor',ARRAY['balladearkivet'],ARRAY['source'],true,true),
   ($4,'both@test.invalid','Begge','editor',ARRAY['folkedans','balladearkivet'],ARRAY['source'],true,true),
   ($5,'scoped-admin@test.invalid','Avgrensa admin','admin',ARRAY['folkedans'],ARRAY['source'],true,true)`,
      [admin, dance, archive, both, scopedAdmin],
    );
    assert.equal(mayEdit(await read("dance@test.invalid"), "source"), false);
    assert.equal(mayPublishMelodies(await read("archive@test.invalid")), false);
    assert.equal(
      mayAccessSite(await read("scoped-admin@test.invalid"), "balladearkivet"),
      false,
    );
    assert.equal(
      mayManageEditors(await read("scoped-admin@test.invalid")),
      false,
    );
    assert.equal(
      mayAccessSite(await read("both@test.invalid"), "folkedans"),
      true,
    );
    assert.equal(mayEdit(await read("both@test.invalid"), "source"), true);
    await assert.rejects(
      () =>
        store.createProposal(
          {
            kind: "source",
            action: "edit",
            entity_id: "test",
            target_id: null,
            payload: { label: "Test", aliases: [], details: {} },
            selected_links: [],
            base_versions: { test: 1 },
            reason: "Syntetisk retting av kjelde.",
            evidence: "",
            contact_name: "",
            contact_email: "",
            wants_credit: false,
          },
          "dance@test.invalid",
          "synthetic",
        ),
      forbidden,
    );
    await transaction(seedMelodies);
    await assert.rejects(
      () =>
        melodies.setMelodyTempo(
          "archive@test.invalid",
          "falkvord-lommannsson",
          80,
          1,
        ),
      forbidden,
    );
    await melodies.setMelodyTempo(
      "dance@test.invalid",
      "falkvord-lommannsson",
      80,
      1,
    );
    const access = {
      email: "new-dance@test.invalid",
      name: "Ny dans",
      sites: ["folkedans"] as const,
      domains: ["source"] as const,
      can_publish: true,
      can_publish_folkedans: true,
      active: true,
    };
    await assert.rejects(
      () =>
        store.saveEditor("scoped-admin@test.invalid", {
          ...access,
          sites: [...access.sites],
          domains: [...access.domains],
        }),
      forbidden,
    );
    await store.saveEditor("admin@test.invalid", {
      ...access,
      sites: [...access.sites],
      domains: [...access.domains],
    });
    const added = await read(access.email);
    assert.deepEqual(added.domains, []);
    assert.equal(added.can_publish, false);
    assert.equal(added.can_publish_folkedans, true);
    await assert.rejects(
      () =>
        store.saveEditor("admin@test.invalid", {
          ...access,
          email: "bad@test.invalid",
          sites: [],
          domains: [],
        }),
      /Vel folkedans/,
    );
    await profile.saveOwnName(dance, "  Nytt namn  ");
    assert.equal((await read("dance@test.invalid")).name, "Nytt namn");
    const before = await read("dance@test.invalid");
    await assert.rejects(
      () =>
        profile.beginEmailChange(dance, before.email, "archive@test.invalid"),
      /annan redaktør/,
    );
    const pending = await profile.beginEmailChange(
      dance,
      before.email,
      " NEW@Test.invalid ",
    );
    assert.equal(pending.email, "new@test.invalid");
    assert.equal((await read(before.email)).id, dance);
    const stored = await engine.query<{ token_hash: string }>(
      "SELECT token_hash FROM redaksjon.editor_email_changes WHERE editor_id=$1",
      [dance],
    );
    assert.notEqual(stored.rows[0].token_hash, pending.token);
    assert.equal(
      await profile.mayUseEmailChange(
        pending.token,
        pending.email,
        before.email,
      ),
      true,
    );
    assert.equal(
      await profile.mayUseEmailChange(
        pending.token,
        pending.email,
        "archive@test.invalid",
      ),
      false,
    );
    assert.equal(
      await profile.mayUseEmailChange(
        "x".repeat(43),
        pending.email,
        before.email,
      ),
      false,
    );
    await assert.rejects(
      () => profile.completeEmailChange(pending.token, pending.email, false),
      forbidden,
    );
    await assert.rejects(
      () =>
        profile.completeEmailChange(pending.token, "wrong@test.invalid", true),
      /ugyldig/,
    );
    await profile.completeEmailChange(pending.token, pending.email, true);
    assert.equal(
      await store.editorFor(before.email),
      null,
      "Old sessions lose editorial access",
    );
    assert.deepEqual(
      await read(pending.email),
      { ...before, email: pending.email },
      "ID, name, role and rights must be preserved",
    );
    await assert.rejects(
      () => profile.completeEmailChange(pending.token, pending.email, true),
      /ugyldig/,
    );
    assert.equal(await profile.pendingEmailChange(pending.token), null);
    const exp = await profile.beginEmailChange(
      archive,
      "archive@test.invalid",
      "expires@test.invalid",
    );
    await engine.query(
      "UPDATE redaksjon.editor_email_changes SET expires_at=now()-interval '1 minute' WHERE editor_id=$1",
      [archive],
    );
    await assert.rejects(
      () => profile.completeEmailChange(exp.token, exp.email, true),
      /ugyldig/,
    );
    assert.equal((await read("archive@test.invalid")).id, archive);
    const revoked = await profile.beginEmailChange(
      archive,
      "archive@test.invalid",
      "revoked@test.invalid",
    );
    await engine.query(
      "UPDATE redaksjon.editors SET active=false WHERE id=$1",
      [archive],
    );
    await assert.rejects(
      () => profile.completeEmailChange(revoked.token, revoked.email, true),
      /ugyldig/,
    );
    await engine.query("UPDATE redaksjon.editors SET active=true WHERE id=$1", [
      archive,
    ]);
    const first = await profile.beginEmailChange(
      both,
      "both@test.invalid",
      "first@test.invalid",
    );
    const second = await profile.beginEmailChange(
      both,
      "both@test.invalid",
      "second@test.invalid",
    );
    await assert.rejects(
      () => profile.completeEmailChange(first.token, first.email, true),
      /ugyldig/,
    );
    await engine.query(
      "INSERT INTO redaksjon.editors(email,name) VALUES('second@test.invalid','Invitert i mellomtida')",
    );
    await assert.rejects(
      () => profile.completeEmailChange(second.token, second.email, true),
      /annan redaktør/,
    );
    assert.equal((await read("both@test.invalid")).id, both);
    assert.notEqual((await read(second.email)).id, both);
    const changedRights = await profile.beginEmailChange(
      added.id,
      added.email,
      "moved-with-new-rights@test.invalid",
    );
    await store.saveEditor("admin@test.invalid", {
      email: added.email,
      name: added.name,
      sites: ["balladearkivet"],
      domains: ["source"],
      can_publish: true,
      can_publish_folkedans: false,
      active: true,
    });
    await profile.completeEmailChange(
      changedRights.token,
      changedRights.email,
      true,
    );
    assert.deepEqual(
      (await read(changedRights.email)).sites,
      ["balladearkivet"],
      "Email confirmation must preserve the current rights, not the rights at request time",
    );
    assert.equal(
      (await read(changedRights.email)).can_publish_folkedans,
      false,
    );
    const limited = randomUUID();
    await engine.query(
      "INSERT INTO redaksjon.editors(id,email,name) VALUES($1,'rate@test.invalid','Ratetest')",
      [limited],
    );
    for (let i = 0; i < 3; i++)
      await profile.beginEmailChange(
        limited,
        "rate@test.invalid",
        `target${i}@test.invalid`,
      );
    await assert.rejects(
      () =>
        profile.beginEmailChange(
          limited,
          "rate@test.invalid",
          "target4@test.invalid",
        ),
      (error: any) => error.status === 429,
    );
    const migration = await readFile(
      new URL(
        "../data/migrations/20261204-redaksjon-tilgang-profil.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await engine.exec(migration);
    await engine.exec(migration);
    assert.deepEqual((await read("new@test.invalid")).sites, ["folkedans"]);
    const adminChange = await profile.beginEmailChange(
      admin,
      "admin@test.invalid",
      "new-admin@test.invalid",
    );
    await profile.completeEmailChange(
      adminChange.token,
      adminChange.email,
      true,
    );
    await transaction((db: any) => seedAdministrator(db, "admin@test.invalid"));
    assert.equal(
      await store.editorFor("admin@test.invalid"),
      null,
      "A repeated migration must not restore the old admin address",
    );
    assert.equal((await read("new-admin@test.invalid")).id, admin);
  } finally {
    await engine.close();
  }
});
