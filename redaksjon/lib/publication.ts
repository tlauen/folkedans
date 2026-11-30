import { createHash } from "node:crypto";
import { transaction, rows } from "./db.ts";
import { publicSnapshot, AppError } from "./store.ts";
import { canonicalJson } from "./domain.ts";
export type Batch = {
  id: string;
  revision: string;
  state: string;
  content: string;
  content_hash: string;
  run_id: string;
  commit_sha: string | null;
  error: string;
  created_at: string;
  updated_at: string;
  live_at: string | null;
};
export async function hasPendingPublication() {
  return (
    (
      await rows<{ pending: boolean }>(
        "SELECT revision>live_revision AS pending FROM publication_state WHERE id=1",
      )
    )[0]?.pending || false
  );
}
export async function recentPublications() {
  return rows<Omit<Batch, "content">>(
    "SELECT id,revision,state,content_hash,run_id,commit_sha,error,created_at,updated_at,live_at FROM publication_batches ORDER BY created_at DESC LIMIT 10",
  );
}
export async function claimPublication(runId: string) {
  return transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    const pending = (
      await db.query<Batch>(
        "SELECT * FROM publication_batches WHERE state<>'live' ORDER BY created_at LIMIT 1 FOR UPDATE",
      )
    ).rows[0];
    if (pending) {
      if (
        pending.state === "building" &&
        pending.run_id !== runId &&
        Date.now() - new Date(pending.updated_at).getTime() < 30 * 60 * 1000
      )
        return null;
      await db.query(
        "UPDATE publication_batches SET state='building',run_id=$2,error='',updated_at=now() WHERE id=$1",
        [pending.id, runId],
      );
      await db.query(
        "UPDATE changes SET status=CASE WHEN status IN ('undo_queued','undo_publishing') THEN 'undo_publishing' ELSE 'publishing' END WHERE publication_revision<=$1 AND status IN ('queued','publishing','failed','undo_queued','undo_publishing')",
        [pending.revision],
      );
      return { ...pending, run_id: runId, state: "building" };
    }
    const state = (
      await db.query<{ revision: string; live_revision: string }>(
        "SELECT * FROM publication_state WHERE id=1 FOR UPDATE",
      )
    ).rows[0];
    if (!state || BigInt(state.revision) <= BigInt(state.live_revision))
      return null;
    const content = canonicalJson(await publicSnapshot(db)) + "\n";
    const hash = createHash("sha256").update(content).digest("hex");
    const batch = (
      await db.query<Batch>(
        "INSERT INTO publication_batches(revision,state,content,content_hash,run_id) VALUES($1,'building',$2,$3,$4) RETURNING *",
        [state.revision, content, hash, runId],
      )
    ).rows[0];
    await db.query(
      "UPDATE changes SET status=CASE WHEN status='undo_queued' THEN 'undo_publishing' ELSE 'publishing' END WHERE publication_revision<=$1 AND status IN ('queued','undo_queued')",
      [state.revision],
    );
    return batch;
  });
}
export async function batchForRun(id: string, runId: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new AppError("Ugyldig publisering.");
  const b = (
    await rows<Batch>(
      "SELECT * FROM publication_batches WHERE id=$1 AND run_id=$2",
      [id, runId],
    )
  )[0];
  if (!b)
    throw new AppError("Publiseringa høyrer ikkje til denne jobben.", 403);
  return b;
}
export async function recordCommit(id: string, runId: string, sha: string) {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new AppError("Ugyldig versjon.");
  await batchForRun(id, runId);
  await rows(
    "UPDATE publication_batches SET commit_sha=$3,updated_at=now() WHERE id=$1 AND run_id=$2",
    [id, runId, sha],
  );
}
export async function verifyLive(batch: Pick<Batch, "id" | "content_hash">) {
  try {
    const response = await fetch(
      "https://folkedans.net/ballade/redaksjon/publisering.json?verify=" +
        batch.id,
      { cache: "no-store", signal: AbortSignal.timeout(15000) },
    );
    if (!response.ok) return false;
    const marker = await response.json();
    if (
      marker.publication_id !== batch.id ||
      marker.content_hash !== batch.content_hash
    )
      return false;
    const data = await fetch(
      "https://folkedans.net/ballade/redaksjon/data.json?verify=" + batch.id,
      { cache: "no-store", signal: AbortSignal.timeout(15000) },
    );
    if (!data.ok) return false;
    return (
      createHash("sha256")
        .update(Buffer.from(await data.arrayBuffer()))
        .digest("hex") === batch.content_hash
    );
  } catch {
    return false;
  }
}
export async function markLive(batch: Pick<Batch, "id" | "revision">) {
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    await db.query(
      "UPDATE publication_batches SET state='live',error='',live_at=now(),updated_at=now() WHERE id=$1",
      [batch.id],
    );
    await db.query(
      "UPDATE publication_state SET live_revision=GREATEST(live_revision,$1) WHERE id=1",
      [batch.revision],
    );
    const changed = (
      await db.query<{ id: string }>(
        "UPDATE changes SET status=CASE WHEN status IN ('undo_queued','undo_publishing') THEN 'reverted' ELSE 'live' END,published_at=now() WHERE publication_revision<=$1 AND status IN ('queued','publishing','failed','undo_queued','undo_publishing') RETURNING id",
        [batch.revision],
      )
    ).rows;
    for (const c of changed)
      await db.query(
        "INSERT INTO audit(change_id,event,note) VALUES($1,'Publisert i Balladearkivet','Endringa er kontrollert på den offentlege nettsida.')",
        [c.id],
      );
  });
}
export async function reconcilePublication() {
  const pending = await rows<Batch>(
    "SELECT * FROM publication_batches WHERE state<>'live' ORDER BY created_at LIMIT 1",
  );
  if (pending[0] && (await verifyLive(pending[0]))) {
    await markLive(pending[0]);
    return true;
  }
  return false;
}
export async function finishPublication(
  id: string,
  runId: string,
  failed = false,
) {
  const batch = await batchForRun(id, runId);
  if (batch.state === "live") return true;
  if (await verifyLive(batch)) {
    await markLive(batch);
    return true;
  }
  if (!failed)
    throw new AppError("Den offentlege sida er ikkje oppdatert enno.", 409);
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    await db.query(
      "UPDATE publication_batches SET state='failed',error='Publiseringa vart avbroten. Ho blir prøvd på nytt automatisk.',updated_at=now() WHERE id=$1 AND run_id=$2",
      [id, runId],
    );
    await db.query(
      "UPDATE changes SET status='failed' WHERE publication_revision<=$1 AND status='publishing'",
      [batch.revision],
    );
  });
  return false;
}
