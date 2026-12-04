import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mayEdit,
  mayPublish,
  publicCredit,
  proposalInput,
  recordFeedbackMatchesStatus,
  recordFeedbackInput,
  type Editor,
} from "../lib/domain.ts";
const editor: Editor = {
  id: "one",
  email: "editor@example.org",
  name: "Fagredaktør",
  role: "editor",
  domains: ["source"],
  can_publish: false,
  sites: ["balladearkivet"],
  can_publish_folkedans: false,
  active: true,
};
const valid = {
  kind: "person",
  action: "edit",
  entity_id: "bugge",
  target_id: null,
  payload: {
    label: "Sophus Bugge",
    aliases: ["S. Bugge", "S.Bugge"],
    details: { roller: "Oppskrivar" },
  },
  selected_links: [],
  base_versions: { bugge: 1 },
  reason: "Namneformene viser til same innsamlar.",
  evidence: "Katalog og sidetal",
  contact_name: "",
  contact_email: "",
  wants_credit: false,
};
test("fagområde og publiseringsrett blir handheva kvar for seg", () => {
  assert.equal(mayEdit(editor, "source"), true);
  assert.equal(mayEdit(editor, "person"), false);
  assert.equal(mayPublish(editor, "source"), false);
  assert.equal(mayPublish({ ...editor, can_publish: true }, "source"), true);
  assert.equal(mayPublish({ ...editor, can_publish: true }, "place"), false);
  assert.equal(
    mayEdit({ ...editor, active: false, role: "admin" }, "source"),
    false,
  );
});
test("administrator har alle fagområde, men må vere aktiv", () => {
  assert.equal(mayPublish({ ...editor, role: "admin" }, "place"), true);
  assert.equal(
    mayPublish({ ...editor, role: "admin", active: false }, "place"),
    false,
  );
});
test("anonyme bidrag krev ikkje kontaktopplysningar", () => {
  assert.equal(proposalInput.safeParse(valid).success, true);
});
test("arkivtilbakemelding krev gyldig oppskriftstype og ei forklaring", () => {
  const feedback = {
    record_id: "A004:0001",
    issue: "tsb",
    reason: "TSB-nummeret ser ut til å vere feil.",
    evidence: "Katalogen fører denne som A005.",
    contact_name: "",
    contact_email: "",
  };
  assert.equal(recordFeedbackInput.safeParse(feedback).success, true);
  for (const issue of ["person", "source", "place", "other"]) {
    assert.equal(
      recordFeedbackInput.safeParse({ ...feedback, issue }).success,
      true,
    );
  }
  assert.equal(
    recordFeedbackInput.safeParse({ ...feedback, issue: "text" }).success,
    false,
  );
  assert.equal(
    recordFeedbackInput.safeParse({ ...feedback, reason: "Feil" }).success,
    false,
  );
  assert.equal(
    recordFeedbackInput.safeParse({
      ...feedback,
      contact_email: "ugyldig",
    }).success,
    false,
  );
});
test("framlegg viser berre opne arkivtilbakemeldingar som standard", () => {
  assert.equal(recordFeedbackMatchesStatus("new", "open"), true);
  assert.equal(recordFeedbackMatchesStatus("reviewing", "open"), true);
  for (const status of ["resolved", "rejected", "closed"] as const)
    assert.equal(recordFeedbackMatchesStatus(status, "open"), false);
  assert.equal(recordFeedbackMatchesStatus("rejected", "rejected"), true);
  assert.equal(recordFeedbackMatchesStatus("rejected", "all"), true);
});
test("kreditering krev uttrykkeleg samtykke og namn", () => {
  assert.equal(publicCredit("Privat bidragsytar", false), null);
  assert.equal(publicCredit("  Namn  ", true), "Namn");
  assert.equal(
    proposalInput.safeParse({ ...valid, wants_credit: true }).success,
    false,
  );
  assert.equal(
    proposalInput.safeParse({
      ...valid,
      wants_credit: true,
      contact_name: "Kjelde",
    }).success,
    true,
  );
});
test("ugyldig e-post og ukjende metadata blir avviste", () => {
  assert.equal(
    proposalInput.safeParse({ ...valid, contact_email: "ikkje epost" }).success,
    false,
  );
  assert.equal(
    proposalInput.safeParse({
      ...valid,
      payload: { ...valid.payload, details: { contact_email: "privat" } },
    }).success,
    false,
  );
});
test("samanslåing krev eit anna mål, og deling krev oppskrifter", () => {
  assert.equal(
    proposalInput.safeParse({ ...valid, action: "merge", target_id: "bugge" })
      .success,
    false,
  );
  assert.equal(
    proposalInput.safeParse({
      ...valid,
      action: "merge",
      target_id: "sophus",
      base_versions: { bugge: 1, sophus: 2 },
    }).success,
    true,
  );
  assert.equal(
    proposalInput.safeParse({ ...valid, action: "split" }).success,
    false,
  );
});
test("alle typar krev fagleg grunngjeving", () => {
  for (const kind of ["person", "source", "place"])
    assert.equal(
      proposalInput.safeParse({
        ...valid,
        kind,
        reason: "Rett",
        payload: { ...valid.payload, details: {} },
      }).success,
      false,
    );
});

test("fleirsamanslåing krev ulike kjelder og mål utanfor kjeldene", () => {
  const merge = {
    ...valid,
    action: "merge",
    target_id: "stad",
    payload: { ...valid.payload, merge_sources: ["bugge", "annan"] },
    base_versions: { bugge: 1, annan: 2, stad: 1 },
  };
  assert.equal(proposalInput.safeParse(merge).success, true);
  for (const merge_sources of [
    ["bugge", "stad"],
    ["bugge", "bugge"],
    ["annan"],
  ])
    assert.equal(
      proposalInput.safeParse({
        ...merge,
        payload: { ...merge.payload, merge_sources },
      }).success,
      false,
    );
  assert.equal(
    proposalInput.safeParse({ ...merge, action: "edit" }).success,
    false,
  );
});

test("publiseringsdata får stabil kontrollsum uavhengig av JSON-nøkkelrekkjefølgje", async () => {
  const { canonicalJson, publicPath } = await import("../lib/domain.ts");
  assert.equal(
    canonicalJson({ b: 1, a: { d: 2, c: 3 } }),
    canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
  );
  assert.equal(
    publicPath("place", "Aust-Telemark", "abcdefgh1234"),
    "/ballade/geografi/redigert/aust_telemark_abcdefgh/",
  );
});
