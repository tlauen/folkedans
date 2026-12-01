import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { rows, transaction } from "../lib/db.ts";
import {
  createProposal,
  createRecordFeedback,
  incorporate,
  updateRecordFeedback,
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
      assert.equal((await createProposal(base, email, "test")).id, p.id);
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
        () =>
          createProposal(
            {
              ...base,
              payload: { ...base.payload, label: "Utdatert framlegg" },
            },
            email,
            "test",
          ),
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
        await db.query(
          "DELETE FROM publication_batches WHERE content LIKE $1",
          ["%" + prefix + "%"],
        );
        await db.query("DELETE FROM editors WHERE email=$1", [email]);
      });
    }
  },
);

test(
  "database: fleirsamanslåing er atomisk og kan opphevast samla",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const prefix = randomUUID(),
      ids = [0, 1, 2, 3].map((i) => prefix + i),
      email = prefix + "@example.org",
      scoped = "scoped-" + email,
      records = ids.map((id) => id + "record"),
      changes: string[] = [];
    const originalLabels = [
      "Austad test",
      "Austad, Bygland test",
      "Austad i Bygland test",
      "Austad, Setesdal test",
    ];
    try {
      await transaction(async (db) => {
        await db.query(
          "INSERT INTO editors(email,name,role,can_publish) VALUES($1,'Syntetisk fleirsamanslåing','admin',true)",
          [email],
        );
        await db.query(
          "INSERT INTO editors(email,name,domains) VALUES($1,'Avgrensa testredaktør',ARRAY['source'])",
          [scoped],
        );
        for (let i = 0; i < ids.length; i++) {
          await db.query(
            "INSERT INTO entities(id,kind,label,aliases,details) VALUES($1,'place',$2,$3,$4)",
            [
              ids[i],
              originalLabels[i],
              JSON.stringify(["Originalform " + i]),
              { historiskOmrade: "Område " + i },
            ],
          );
          await db.query(
            "INSERT INTO records(id,title,url,metadata) VALUES($1,'Syntetisk oppskrift',$2,'{}')",
            [records[i], "/syntetisk/" + records[i]],
          );
          await db.query(
            "INSERT INTO record_links(record_id,role,entity_id,original_entity_id,raw) VALUES($1,'place',$2,$2,$3)",
            [records[i], ids[i], "Urørt originaltekst " + i],
          );
        }
      });
      const input = {
        kind: "place",
        action: "merge",
        entity_id: ids[0],
        target_id: ids[3],
        payload: {
          label: "Austad samla test",
          aliases: [],
          details: {
            bygd: "Austad",
            dagensKommune: "Bygland",
            distrikt: "Setesdal",
            historiskFylke: "Aust-Agder",
          },
          merge_sources: ids.slice(0, 3),
        },
        selected_links: [],
        base_versions: Object.fromEntries(ids.map((id) => [id, 1])),
        reason: "Syntetisk test av fire ulike oppføringar for same stad.",
        evidence: "Syntetisk dokumentasjon",
        contact_name: "",
        contact_email: "",
        wants_credit: false,
      };
      await assert.rejects(
        () => createProposal(input, scoped, "test"),
        /tilgang/,
      );
      const stale = await createProposal(input, email, "test");
      changes.push(stale.id);
      await transaction((db) =>
        db.query("UPDATE entities SET version=version+1 WHERE id=$1", [ids[2]]),
      );
      await assert.rejects(() => incorporate(stale.id, email), /endra sidan/);
      assert.deepEqual(
        (
          await rows<{ entity_id: string }>(
            "SELECT entity_id FROM record_links WHERE record_id=ANY($1::text[]) ORDER BY record_id",
            [records],
          )
        )
          .map((l) => l.entity_id)
          .sort(),
        [...ids].sort(),
      );
      const fresh = {
        ...input,
        base_versions: { ...input.base_versions, [ids[2]]: 2 },
      };
      const change = await createProposal(fresh, email, "test");
      changes.push(change.id);
      await incorporate(change.id, email);
      const target = (await getEntity(ids[3]))!;
      assert.equal(target.label, "Austad samla test");
      assert.deepEqual(target.details, input.payload.details);
      for (const label of originalLabels)
        assert.ok(target.aliases.includes(label));
      for (let i = 0; i < 3; i++) {
        const source = (await getEntity(ids[i]))!;
        assert.equal(source.active, false);
        assert.equal(source.merged_into, ids[3]);
      }
      const moved = await rows<{
        entity_id: string;
        original_entity_id: string;
        raw: string;
        record_id: string;
      }>("SELECT * FROM record_links WHERE record_id=ANY($1::text[])", [
        records,
      ]);
      assert.equal(moved.length, 4);
      for (const l of moved) {
        assert.equal(l.entity_id, ids[3]);
        const i = records.indexOf(l.record_id);
        assert.equal(l.original_entity_id, ids[i]);
        assert.equal(l.raw, "Urørt originaltekst " + i);
      }
      await undo(
        change.id,
        email,
        "Syntetisk oppheving av heile samanslåinga.",
      );
      for (let i = 0; i < 4; i++) {
        const entity = (await getEntity(ids[i]))!;
        assert.equal(entity.active, true);
        assert.equal(entity.label, originalLabels[i]);
        assert.deepEqual(entity.aliases, ["Originalform " + i]);
        assert.equal(
          (
            await rows<{ entity_id: string }>(
              "SELECT entity_id FROM record_links WHERE record_id=$1",
              [records[i]],
            )
          )[0].entity_id,
          ids[i],
        );
      }
    } finally {
      await transaction(async (db) => {
        await db.query("DELETE FROM audit WHERE change_id=ANY($1::uuid[])", [
          changes,
        ]);
        await db.query("DELETE FROM changes WHERE id=ANY($1::uuid[])", [
          changes,
        ]);
        await db.query(
          "DELETE FROM record_links WHERE record_id=ANY($1::text[])",
          [records],
        );
        await db.query("DELETE FROM records WHERE id=ANY($1::text[])", [
          records,
        ]);
        await db.query(
          "UPDATE entities SET merged_into=NULL WHERE id=ANY($1::text[])",
          [ids],
        );
        await db.query("DELETE FROM entities WHERE id=ANY($1::text[])", [ids]);
        await db.query("DELETE FROM editors WHERE email=ANY($1::text[])", [
          [email, scoped],
        ]);
      });
    }
  },
);

test(
  "database: dobbeltklikk gir éi sak, og nyare avgjerd erstattar det gamle framlegget",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const prefix = randomUUID(),
      email = prefix + "@example.org",
      entity = prefix + "place",
      changes: string[] = [];
    try {
      await transaction(async (db) => {
        await db.query(
          "INSERT INTO editors(email,name,role,can_publish) VALUES($1,'Syntetisk publiseringstest','admin',true)",
          [email],
        );
        await db.query(
          "INSERT INTO entities(id,kind,label) VALUES($1,'place','Opphavleg stad')",
          [entity],
        );
      });
      const input = {
        kind: "place",
        action: "edit",
        entity_id: entity,
        target_id: null,
        payload: {
          label: "Aust-Telemark test",
          aliases: [],
          details: { historiskOmrade: "Telemark" },
        },
        selected_links: [],
        base_versions: { [entity]: 1 },
        reason: "Syntetisk test av dobbeltinnsending.",
        evidence: "",
        contact_name: "",
        contact_email: "",
        wants_credit: false,
      };
      const results = await Promise.all([
        createProposal(input, email, "test"),
        createProposal(input, email, "test"),
      ]);
      changes.push(results[0].id);
      assert.equal(results[0].id, results[1].id);
      await transaction((db) =>
        db.query("UPDATE changes SET dedupe_key=NULL WHERE id=$1", [
          results[0].id,
        ]),
      );
      assert.equal(
        (await createProposal(input, email, "test")).id,
        results[0].id,
      );
      const documented = await createProposal(
        { ...input, evidence: "Ny dokumentasjon som skal takast vare på." },
        email,
        "test",
      );
      changes.push(documented.id);
      assert.notEqual(documented.id, results[0].id);
      const older = await createProposal(
        {
          ...input,
          payload: { ...input.payload, label: "Alternativ retting" },
        },
        email,
        "test",
      );
      changes.push(older.id);
      await incorporate(results[0].id, email);
      assert.equal(
        (
          await rows<{ status: string }>(
            "SELECT status FROM changes WHERE id=$1",
            [results[0].id],
          )
        )[0].status,
        "queued",
      );
      const replaced = (
        await rows<{ status: string; superseded_by: string }>(
          "SELECT status,superseded_by FROM changes WHERE id=$1",
          [older.id],
        )
      )[0];
      assert.equal(replaced.status, "superseded");
      assert.equal(replaced.superseded_by, results[0].id);
      await incorporate(results[0].id, email);
      assert.equal((await getEntity(entity))?.version, 2);
      const { claimPublication, batchForRun, finishPublication } =
        await import("../lib/publication.ts");
      // Testgreina er isolert: eldre syntetiske registerendringar kan òg vere med i snapshotet.
      const batch = await claimPublication("123456789");
      assert.ok(batch);
      assert.ok(batch.content.includes("Aust-Telemark test"));
      assert.equal(await claimPublication("987654321"), null);
      await assert.rejects(
        () => batchForRun(batch.id, "987654321"),
        /høyrer ikkje/,
      );
      const originalFetch = globalThis.fetch;
      try {
        globalThis.fetch = async () => new Response("{}", { status: 404 });
        await assert.rejects(
          () => finishPublication(batch.id, "123456789"),
          /ikkje oppdatert/,
        );
        globalThis.fetch = async (input) =>
          new Response(
            String(input).includes("publisering.json")
              ? JSON.stringify({
                  publication_id: batch.id,
                  content_hash: batch.content_hash,
                })
              : "feil innhald",
          );
        await assert.rejects(
          () => finishPublication(batch.id, "123456789"),
          /ikkje oppdatert/,
        );
        globalThis.fetch = async (input) =>
          new Response(
            String(input).includes("publisering.json")
              ? JSON.stringify({
                  publication_id: batch.id,
                  content_hash: batch.content_hash,
                })
              : batch.content,
          );
        assert.equal(await finishPublication(batch.id, "123456789"), true);
        assert.equal(
          (
            await rows<{ status: string }>(
              "SELECT status FROM changes WHERE id=$1",
              [results[0].id],
            )
          )[0].status,
          "live",
        );
      } finally {
        globalThis.fetch = originalFetch;
      }
      await transaction((db) =>
        db.query("DELETE FROM publication_batches WHERE id=$1", [batch.id]),
      );
    } finally {
      await transaction(async (db) => {
        await db.query("DELETE FROM audit WHERE change_id=ANY($1::uuid[])", [
          changes,
        ]);
        await db.query("DELETE FROM changes WHERE id=ANY($1::uuid[])", [
          changes,
        ]);
        await db.query("DELETE FROM entities WHERE id=$1", [entity]);
        await db.query("DELETE FROM editors WHERE email=$1", [email]);
      });
    }
  },
);

test(
  "database: gamle doble saker blir migrerte utan tap av historikk",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const { readFile } = await import("node:fs/promises");
    const schema = await readFile(
      new URL("../data/schema.sql", import.meta.url),
      "utf8",
    );
    const entity = randomUUID(),
      first = randomUUID(),
      second = randomUUID();
    try {
      await transaction(async (db) => {
        await db.query(
          "INSERT INTO entities(id,kind,label,version,edited) VALUES($1,'place','Syntetisk Aust-Telemark',2,true)",
          [entity],
        );
        for (const [id, status] of [
          [first, "approved"],
          [second, "published"],
        ])
          await db.query(
            "INSERT INTO changes(id,kind,action,entity_id,payload,base_versions,reason,status,follow_hash) VALUES($1,'place','edit',$2,$3,$4,'Syntetisk migrering',$5,'test')",
            [
              id,
              entity,
              { label: "Syntetisk Aust-Telemark", aliases: [], details: {} },
              { [entity]: 1 },
              status,
            ],
          );
        await db.query(
          "INSERT INTO audit(change_id,event,before_state) VALUES($1,'Register oppdatert',$2)",
          [second, { entities: [{ id: entity }] }],
        );
        const before = (
          await db.query("SELECT revision FROM publication_state WHERE id=1")
        ).rows[0].revision;
        await db.query(schema);
        const after = (
          await db.query("SELECT revision FROM publication_state WHERE id=1")
        ).rows[0].revision;
        assert.equal(BigInt(after), BigInt(before) + 1n);
        const stale = (
          await db.query(
            "SELECT status,superseded_by FROM changes WHERE id=$1",
            [first],
          )
        ).rows[0];
        assert.equal(stale.status, "superseded");
        assert.equal(stale.superseded_by, second);
        assert.equal(
          (await db.query("SELECT status FROM changes WHERE id=$1", [second]))
            .rows[0].status,
          "queued",
        );
        await db.query(schema);
        assert.equal(
          (await db.query("SELECT revision FROM publication_state WHERE id=1"))
            .rows[0].revision,
          after,
        );
      });
    } finally {
      await transaction(async (db) => {
        await db.query("DELETE FROM audit WHERE change_id=ANY($1::uuid[])", [
          [first, second],
        ]);
        await db.query("DELETE FROM changes WHERE id=ANY($1::uuid[])", [
          [first, second],
        ]);
        await db.query("DELETE FROM entities WHERE id=$1", [entity]);
      });
    }
  },
);

test(
  "database: nye oppføringar får offentleg adresse og knytt kreditering",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const prefix = randomUUID(),
      email = prefix + "@example.org";
    let change = "",
      entity = "";
    try {
      await transaction((db) =>
        db.query(
          "INSERT INTO editors(email,name,role,can_publish) VALUES($1,'Syntetisk ny oppføring','admin',true)",
          [email],
        ),
      );
      const input = {
        kind: "place",
        action: "create",
        entity_id: null,
        target_id: null,
        payload: {
          label: "Syntetisk ny stad " + prefix,
          aliases: [],
          details: {},
        },
        selected_links: [],
        base_versions: {},
        reason: "Syntetisk test av ny oppføring.",
        evidence: "",
        contact_name: "Kreditert testnamn",
        contact_email: "private@example.org",
        wants_credit: true,
      };
      change = (await createProposal(input, email, "test")).id;
      await incorporate(change, email);
      const stored = (
        await rows<{ payload: { created_entity_id: string } }>(
          "SELECT payload FROM changes WHERE id=$1",
          [change],
        )
      )[0];
      entity = stored.payload.created_entity_id;
      assert.ok(entity);
      assert.match(
        (await getEntity(entity))!.public_path,
        /^\/ballade\/geografi\/redigert\//,
      );
      const exported = await exportPublic();
      const decision = exported.decisions.find((p) => p.id === change)!;
      assert.ok(decision.entity_ids.includes(entity));
      assert.equal(decision.credit, "Kreditert testnamn");
      assert.equal(
        JSON.stringify(exported).includes("private@example.org"),
        false,
      );
      await undo(change, email, "Syntetisk oppheving av ny oppføring.");
      assert.equal((await getEntity(entity))!.active, false);
    } finally {
      await transaction(async (db) => {
        if (change) {
          await db.query("DELETE FROM audit WHERE change_id=$1", [change]);
          await db.query("DELETE FROM changes WHERE id=$1", [change]);
        }
        if (entity)
          await db.query("DELETE FROM entities WHERE id=$1", [entity]);
        await db.query("DELETE FROM editors WHERE email=$1", [email]);
      });
    }
  },
);

for (const kind of ["person", "source"] as const)
  test(
    "database: fleirsamanslåing av " + kind,
    { skip: process.env.RUN_DATABASE_TESTS !== "1" },
    async () => {
      const prefix = randomUUID(),
        ids = [0, 1, 2].map((i) => prefix + i),
        email = prefix + "@example.org",
        records = ids.map((id) => id + "record"),
        role = kind === "person" ? "collector" : "source";
      let change = "";
      const details =
        kind === "person"
          ? { roller: "Oppskrivar / innsamlar", levetid: "1800–1870" }
          : {
              arkiv: "Syntetisk arkiv",
              samling: "Syntetisk samling",
              bok: "Syntetisk bok",
              band: "I",
              utgåve: "1900",
            };
      try {
        await transaction(async (db) => {
          await db.query(
            "INSERT INTO editors(email,name,domains,can_publish) VALUES($1,$2,$3,true)",
            [email, "Syntetisk fagredaktør", [kind]],
          );

          for (let i = 0; i < ids.length; i++) {
            await db.query(
              "INSERT INTO entities(id,kind,label,aliases) VALUES($1,$2,$3,$4)",
              [
                ids[i],
                kind,
                "Variant " + i,
                JSON.stringify(["Originalform " + i]),
              ],
            );
            await db.query(
              "INSERT INTO records(id,title,url,metadata) VALUES($1,'Syntetisk oppskrift',$2,'{}')",
              [records[i], "/syntetisk/" + records[i]],
            );
            await db.query(
              "INSERT INTO record_links(record_id,role,entity_id,original_entity_id,raw) VALUES($1,$2,$3,$3,$4)",
              [records[i], role, ids[i], "Originaltekst " + i],
            );
          }
        });
        const input = {
          kind,
          action: "merge",
          entity_id: ids[0],
          target_id: ids[2],
          payload: {
            label: "Samla " + kind,
            aliases: [],
            details,
            merge_sources: ids.slice(0, 2),
          },
          selected_links: [],
          base_versions: Object.fromEntries(ids.map((id) => [id, 1])),
          reason: "Dokumentert syntetisk samanslåing av tre oppføringar.",
          evidence: "Syntetisk kjelde",
          contact_name: "",
          contact_email: "",
          wants_credit: false,
        };
        await assert.rejects(
          () =>
            createProposal(
              {
                ...input,
                kind: kind === "person" ? "source" : "person",
                payload: { ...input.payload, details: {} },
              },
              email,
              "test",
            ),
          /tilgang/,
        );
        change = (await createProposal(input, email, "test")).id;
        await incorporate(change, email);
        const target = (await getEntity(ids[2]))!;
        assert.equal(target.kind, kind);
        assert.equal(target.label, "Samla " + kind);
        assert.deepEqual(target.details, details);
        for (let i = 0; i < 3; i++) {
          assert.ok(target.aliases.includes("Variant " + i));
          assert.ok(target.aliases.includes("Originalform " + i));
          const link = (
            await rows<{ entity_id: string; raw: string }>(
              "SELECT entity_id,raw FROM record_links WHERE record_id=$1 AND role=$2",
              [records[i], role],
            )
          )[0];
          assert.equal(link.entity_id, ids[2]);
          assert.equal(link.raw, "Originaltekst " + i);
        }
        await undo(change, email, "Opphev den syntetiske samanslåinga.");
        for (let i = 0; i < 3; i++) {
          assert.equal((await getEntity(ids[i]))!.active, true);
          assert.equal(
            (
              await rows<{ entity_id: string }>(
                "SELECT entity_id FROM record_links WHERE record_id=$1 AND role=$2",
                [records[i], role],
              )
            )[0].entity_id,
            ids[i],
          );
        }
      } finally {
        await transaction(async (db) => {
          if (change) {
            await db.query("DELETE FROM audit WHERE change_id=$1", [change]);
            await db.query("DELETE FROM changes WHERE id=$1", [change]);
          }
          await db.query(
            "DELETE FROM record_links WHERE record_id=ANY($1::text[])",
            [records],
          );
          await db.query("DELETE FROM records WHERE id=ANY($1::text[])", [
            records,
          ]);
          await db.query(
            "UPDATE entities SET merged_into=NULL WHERE id=ANY($1::text[])",
            [ids],
          );
          await db.query("DELETE FROM entities WHERE id=ANY($1::text[])", [
            ids,
          ]);
          await db.query("DELETE FROM editors WHERE email=$1", [email]);
        });
      }
    },
  );
test(
  "database: arkivtilbakemelding blir lagra og handsama i redaksjonskøa",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    const record = randomUUID() + "record";
    const rateKey = "synthetic-feedback-" + record;
    const rateHash = createHmac(
      "sha256",
      process.env.NEON_AUTH_COOKIE_SECRET || "local-only",
    )
      .update(rateKey)
      .digest("hex");
    let feedback = "";
    try {
      await transaction((db) =>
        db.query(
          "INSERT INTO records(id,title,url,metadata) VALUES($1,$2,$3,$4)",
          [
            record,
            "Syntetisk balladetittel",
            "/syntetisk/" + record + "/",
            JSON.stringify({ bin: "0001", tsb: "A004" }),
          ],
        ),
      );
      feedback = await createRecordFeedback(
        {
          record_id: record,
          issue: "both",
          reason: "Tittel og TSB-nummer må kontrollerast.",
          evidence: "Syntetisk kjeldereferanse",
          contact_name: "",
          contact_email: "",
        },
        rateKey,
      );
      const saved = (
        await rows<{
          record_title: string;
          record_bin: string;
          record_tsb: string;
          issue: string;
          status: string;
        }>(
          "SELECT record_title,record_bin,record_tsb,issue,status FROM record_feedback WHERE id=$1",
          [feedback],
        )
      )[0];
      assert.deepEqual(saved, {
        record_title: "Syntetisk balladetittel",
        record_bin: "0001",
        record_tsb: "A004",
        issue: "both",
        status: "new",
      });
      await updateRecordFeedback(
        feedback,
        "resolved",
        "Katalogen er kontrollert.",
      );
      assert.equal(
        (
          await rows<{ status: string }>(
            "SELECT status FROM record_feedback WHERE id=$1",
            [feedback],
          )
        )[0].status,
        "resolved",
      );
      await assert.rejects(
        () => updateRecordFeedback(feedback, "rejected", ""),
        /kvifor meldinga vart avvist/,
      );
      await updateRecordFeedback(
        feedback,
        "rejected",
        "Meldinga vart avvist fordi kjeldene stadfestar opplysningane.",
      );
      assert.equal(
        (
          await rows<{ status: string }>(
            "SELECT status FROM record_feedback WHERE id=$1",
            [feedback],
          )
        )[0].status,
        "rejected",
      );
    } finally {
      await transaction(async (db) => {
        if (feedback)
          await db.query("DELETE FROM record_feedback WHERE id=$1", [feedback]);
        await db.query("DELETE FROM rate_limits WHERE key=$1", [rateHash]);
        await db.query("DELETE FROM records WHERE id=$1", [record]);
      });
    }
  },
);
