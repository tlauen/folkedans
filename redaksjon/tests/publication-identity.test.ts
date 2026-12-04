import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedWorkflow } from "../lib/github-identity.ts";
const valid = {
  repository: "tlauen/folkedans",
  repository_id: "1173593103",
  ref: "refs/heads/main",
  workflow_ref:
    "tlauen/folkedans/.github/workflows/publiser-balladearkivet.yml@refs/heads/main",
  event_name: "workflow_dispatch",
  run_id: "12345",
};
test("berre den avtalte publiseringsjobben på main får tilgang", () => {
  assert.equal(allowedWorkflow(valid), true);
  for (const change of [
    { repository: "other/folkedans" },
    { repository_id: "999" },
    { ref: "refs/heads/test" },
    {
      workflow_ref:
        "tlauen/folkedans/.github/workflows/annan.yml@refs/heads/main",
    },
    { event_name: "pull_request" },
    { run_id: "../other" },
  ])
    assert.equal(allowedWorkflow({ ...valid, ...change }), false);
});

test("folkedans-jobben og arkivjobben har skilde fullmakter", () => {
  const dance = {
    ...valid,
    workflow_ref:
      "tlauen/folkedans/.github/workflows/publiser-folkedans.yml@refs/heads/main",
  };
  assert.equal(allowedWorkflow(dance, "folkedans"), true);
  assert.equal(allowedWorkflow(dance), false);
  assert.equal(allowedWorkflow(valid, "folkedans"), false);
  assert.equal(
    allowedWorkflow({ ...dance, event_name: "pull_request" }, "folkedans"),
    false,
  );
});
