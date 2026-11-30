import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { rows, transaction } from "../lib/db.ts";
import {
  createProposal,
  incorporate,
  undo,
  getEntity,
  exportPublic,
} from "../lib/store.ts";
// Berre uttrykkeleg aktiverte syntetiske integrasjonstestar. Ingen innloggings-e-post blir send.
test(
  "database: samanslåing, oppheving, gamle versjonar og privat eksport",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const prefix = randomUUID(),
      a = prefix + "a",
      b = prefix + "b",
      email = prefix + "@example.org";
    const changes: string[] = [];
    const record = prefix + "record";
    try {
      await transaction(async (db) => {
        await db.query(
          "INSERT INTO editors(email,name,role,can_publish) VALUES($1,'Syntetisk integrasjonstest','admin',true)",
          [email],
        );
        await db.query(
          "INSERT INTO entities(id,kind,label) VALUES($1,'person','S. Testbugge'),($2,'person','Sophus Testbugge')",
          [a, b],
        );
        await db.query(
          "INSERT INTO records(id,title,url,metadata) VALUES($1,'Syntetisk testoppskrift','/syntetisk-test/','{}')",
          [record],
        );
        await db.query(
          "INSERT INTO record_links(record_id,role,entity_id,original_entity_id,raw) VALUES($1,'collector',$2,$2,'S. Testbugge i originalkjelda')",
          [record, a],
        );
      });
      const base = {
        kind: "person",
        action: "merge",
        entity_id: a,
        target_id: b,
        payload: { label: "S. Testbugge", aliases: [], details: {} },
        selected_links: [],
        base_versions: { [a]: 1, [b]: 1 },
        reason: "Syntetisk test av same person.",
        evidence: "Syntetisk kjelde",
        contact_name: "Privat testnamn " + prefix,
        contact_email: "private-" + email,
        wants_credit: false,
      };
      const p = await createProposal(base, email, "test");
      changes.push(p.id);
      await assert.rejects(
        () => incorporate(p.id, "ikkje-invitert@example.org"),
        /tilgang/,
      );
      assert.equal((await getEntity(a))?.active, true);
      await incorporate(p.id, email);
      assert.equal((await getEntity(a))?.merged_into, b);
      assert.equal((await getEntity(b))?.version, 2);
      const moved = (
        await rows<{
          entity_id: string;
          raw: string;
          original_entity_id: string;
        }>("SELECT * FROM record_links WHERE record_id=$1", [record])
      )[0];
      assert.equal(moved.entity_id, b);
      assert.equal(moved.original_entity_id, a);
      assert.equal(moved.raw, "S. Testbugge i originalkjelda");
      const exported = JSON.stringify(await exportPublic());
      assert.equal(exported.includes("Privat testnamn " + prefix), false);
      assert.equal(exported.includes("private-" + email), false);
      await assert.rejects(() => createProposal(base, email, "test"), /aktive/);
      await undo(p.id, email, "Syntetisk oppheving av testavgjerd.");
      assert.equal((await getEntity(a))?.active, true);
      assert.equal((await getEntity(a))?.merged_into, null);
      assert.equal(
        (
          await rows<{ entity_id: string }>(
            "SELECT entity_id FROM record_links WHERE record_id=$1",
            [record],
          )
        )[0].entity_id,
        a,
      );
      await assert.rejects(
        () => createProposal(base, email, "test"),
        /endra sidan/,
      );
      const fresh = {
        ...base,
        action: "edit",
        target_id: null,
        base_versions: { [a]: 3 },
        payload: { ...base.payload, label: "Nytt testnamn" },
      };
      const p2 = await createProposal(fresh, email, "test");
      changes.push(p2.id);
      await incorporate(p2.id, email);
      assert.equal((await getEntity(a))?.label, "Nytt testnamn");
      const p3 = await createProposal(
        {
          ...fresh,
          base_versions: { [a]: 4 },
          payload: { ...fresh.payload, label: "Endå nyare testnamn" },
        },
        email,
        "test",
      );
      changes.push(p3.id);
      await incorporate(p3.id, email);
      await assert.rejects(
        () => undo(p2.id, email, "Oppheving skal stoppast av nyare endring."),
        /Seinare endringar/,
      );
      assert.equal((await getEntity(a))?.label, "Endå nyare testnamn");
    } finally {
      await transaction(async (db) => {
        await db.query("DELETE FROM audit WHERE change_id=ANY($1::uuid[])", [
          changes,
        ]);
        await db.query("DELETE FROM changes WHERE id=ANY($1::uuid[])", [
          changes,
        ]);
        await db.query(
          "UPDATE entities SET merged_into=NULL WHERE id=ANY($1::text[])",
          [[a, b]],
        );
        await db.query("DELETE FROM record_links WHERE record_id=$1", [record]);
        await db.query("DELETE FROM records WHERE id=$1", [record]);
        await db.query("DELETE FROM entities WHERE id=ANY($1::text[])", [
          [a, b],
        ]);
        await db.query("DELETE FROM editors WHERE email=$1", [email]);
      });
    }
  },
);
