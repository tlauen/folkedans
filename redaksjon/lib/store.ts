import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { rows, transaction } from "./db.ts";
import {
  canonicalJson,
  publicPath,
  changeEntityIds,
  proposalInput,
  recordFeedbackInput,
  recordFeedbackStatuses,
  mayEdit,
  mayManageEditors,
  editorialSites,
  type EditorialSite,
  mayPublish,
  publicCredit,
  type Entity,
  type Editor,
  type Kind,
  type Proposal,
  type RecordFeedback,
} from "./domain.ts";
export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
export async function editorFor(email: string) {
  return (
    (
      await rows<Editor>(
        "SELECT * FROM editors WHERE email=$1 AND active=true",
        [email.toLowerCase()],
      )
    )[0] || null
  );
}
async function actor(
  db: PoolClient,
  email: string,
  kind?: Kind,
  publishing = false,
) {
  const user = (
    await db.query<Editor>(
      "SELECT * FROM editors WHERE email=$1 AND active=true FOR SHARE",
      [email.toLowerCase()],
    )
  ).rows[0];
  if (
    !user ||
    (kind && !(publishing ? mayPublish(user, kind) : mayEdit(user, kind)))
  )
    throw new AppError("Du har ikkje tilgang til denne handlinga.", 403);
  return user;
}
export async function listEntities(q: string, kind?: Kind, page = 1) {
  const values = [`%${q.trim()}%`, kind || null, (Math.max(1, page) - 1) * 40];
  return rows<Entity>(
    `SELECT e.*,count(l.record_id)::int AS count FROM entities e LEFT JOIN record_links l ON l.entity_id=e.id
 WHERE e.active AND ($2::text IS NULL OR e.kind=$2) AND (e.label ILIKE $1 OR e.aliases::text ILIKE $1)
 GROUP BY e.id ORDER BY e.label LIMIT 40 OFFSET $3`,
    values,
  );
}
export async function getEntity(id: string) {
  return (
    (await rows<Entity>("SELECT * FROM entities WHERE id=$1", [id]))[0] || null
  );
}
export async function entityLinks(id: string) {
  return rows<{
    record_id: string;
    role: string;
    raw: string;
    title: string;
    url: string;
    metadata: Record<string, string>;
  }>(
    `SELECT l.record_id,l.role,l.raw,r.title,r.url,r.metadata FROM record_links l JOIN records r ON r.id=l.record_id WHERE l.entity_id=$1 ORDER BY r.title,l.role`,
    [id],
  );
}
export async function contributionRecord(url: string) {
  const record = (
    await rows<{
      id: string;
      title: string;
      url: string;
      bin: string;
      tsb: string;
    }>(
      "SELECT id,title,url,metadata->>'bin' AS bin,metadata->>'tsb' AS tsb FROM records WHERE url=$1",
      [url],
    )
  )[0];
  if (!record) return null;
  const entries = await rows<{
    id: string;
    kind: Kind;
    label: string;
    role: string;
    raw: string;
  }>(
    `SELECT e.id,e.kind,e.label,l.role,l.raw FROM record_links l
     JOIN entities e ON e.id=l.entity_id WHERE l.record_id=$1 AND e.active ORDER BY l.role`,
    [record.id],
  );
  return { ...record, entries };
}
export async function createRecordFeedback(input: unknown, rateKey: string) {
  const parsed = recordFeedbackInput.safeParse(input);
  if (!parsed.success) throw new AppError(parsed.error.issues[0].message);
  const feedback = parsed.data;
  return transaction(async (db) => {
    const bucket = Math.floor(Date.now() / 3600000);
    const key = createHmac(
      "sha256",
      process.env.NEON_AUTH_COOKIE_SECRET || "local-only",
    )
      .update(rateKey)
      .digest("hex");
    const used = (
      await db.query<{ uses: number }>(
        `INSERT INTO rate_limits VALUES ($1,$2,1) ON CONFLICT(key,bucket) DO UPDATE SET uses=rate_limits.uses+1 RETURNING uses`,
        [key, bucket],
      )
    ).rows[0].uses;
    if (used > 5)
      throw new AppError(
        "Du har sendt fleire meldingar på kort tid. Prøv igjen seinare.",
        429,
      );
    await db.query("DELETE FROM rate_limits WHERE bucket<$1", [bucket - 48]);
    const result = await db.query<{ id: string }>(
      `INSERT INTO record_feedback(record_id,record_title,record_url,record_bin,record_tsb,issue,reason,evidence,contact_name,contact_email)
       SELECT id,title,url,COALESCE(metadata->>'bin',''),COALESCE(metadata->>'tsb',''),$2,$3,$4,$5,$6
       FROM records WHERE id=$1 AND metadata->>'tsb' IS NOT NULL
       RETURNING id`,
      [
        feedback.record_id,
        feedback.issue,
        feedback.reason,
        feedback.evidence,
        feedback.contact_name,
        feedback.contact_email,
      ],
    );
    if (!result.rows[0])
      throw new AppError(
        "Oppskrifta finst ikkje, eller manglar TSB-opplysning.",
        404,
      );
    return result.rows[0].id;
  });
}
export async function listRecordFeedback() {
  return rows<RecordFeedback>(
    "SELECT * FROM record_feedback ORDER BY created_at DESC LIMIT 200",
  );
}
export async function updateRecordFeedback(
  id: string,
  status: string,
  decision: string,
) {
  if (!/^[0-9a-f-]{36}$/.test(id))
    throw new AppError("Ugyldig meldingsnummer.");
  if (!recordFeedbackStatuses.some((value) => value === status))
    throw new AppError("Ugyldig status.");
  if (
    (status === "resolved" || status === "rejected") &&
    decision.trim().length < 10
  )
    throw new AppError(
      "Skriv kort kva som vart gjort eller kvifor meldinga vart avvist.",
    );
  if (decision.trim().length > 5000)
    throw new AppError("Merknaden er for lang.");
  const result = await rows<{ id: string }>(
    `UPDATE record_feedback SET status=$2,decision=$3,updated_at=now() WHERE id=$1 RETURNING id`,
    [id, status, decision.trim()],
  );
  if (!result[0]) throw new AppError("Meldinga finst ikkje.", 404);
}
export async function listChanges(status = "", kind?: Kind) {
  return rows<Proposal>(
    `SELECT * FROM changes WHERE ($1 IN ('','all') OR ($1='open' AND status IN ('new','reviewing','needs_info','approved','queued','publishing','failed','undo_queued','undo_publishing')) OR status=$1) AND ($2::text IS NULL OR kind=$2) ORDER BY created_at DESC LIMIT 200`,
    [status, kind || null],
  );
}
export async function getChange(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  return (
    (await rows<Proposal>("SELECT * FROM changes WHERE id=$1", [id]))[0] || null
  );
}
export async function auditLog(id?: string, domains?: Kind[], admin = false) {
  return rows<{
    id: string;
    change_id: string;
    event: string;
    note: string;
    created_at: string;
    name: string;
  }>(
    `SELECT a.id,a.change_id,a.event,a.note,a.created_at,e.name FROM audit a LEFT JOIN editors e ON e.id=a.actor_id WHERE ($1::uuid IS NULL OR change_id=$1) AND ($3::boolean OR (a.change_id IS NOT NULL AND EXISTS(SELECT 1 FROM changes c WHERE c.id=a.change_id AND c.kind=ANY($2::text[])))) ORDER BY a.id DESC LIMIT 100`,
    [id || null, domains || ["person", "source", "place"], admin],
  );
}
// Bruk koplingane frå avgjerda når dei finst, så seinare samanslåingar
// ikkje endrar kva oppskrifter den historiske hendinga viser til.
export async function historyLog(domains: Kind[], admin: boolean) {
  return rows<{
    id: string;
    change_id: string | null;
    event: string;
    note: string;
    created_at: string;
    name: string | null;
    label: string | null;
    records: { id: string; title: string; url: string }[];
  }>(
    `
    WITH recent AS (
      SELECT a.*, e.name, COALESCE(c.payload->>'label', a.after_state->'audio'->>'title') AS label, c.base_versions,
             c.entity_id, c.target_id, c.action, c.selected_links
      FROM audit a LEFT JOIN editors e ON e.id=a.actor_id
      LEFT JOIN changes c ON c.id=a.change_id
      WHERE (a.change_id IS NOT NULL AND ($2::boolean OR c.kind=ANY($1::text[])))
         OR (a.event IN ('Lydkopling endra','Lydtillegg slått på','Lydtillegg slått av','Kjeldekopling endra')
             AND ($2::boolean OR 'source'=ANY($1::text[])))
      ORDER BY a.id DESC LIMIT 100
    )
    SELECT a.id,a.change_id,a.event,a.note,a.created_at,a.name,a.label,
      COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id',r.id,'title',r.title,'url',r.url) ORDER BY r.title,r.url)
        FROM records r WHERE r.id IN (
          SELECT link->>'record_id'
          FROM jsonb_array_elements(COALESCE((
            SELECT s.before_state->'links' FROM audit s
            WHERE s.change_id=a.change_id AND s.before_state IS NOT NULL
            ORDER BY s.id DESC LIMIT 1
          ), '[]'::jsonb)) link
          WHERE a.action<>'split' OR a.selected_links ? ((link->>'record_id') || '|' || (link->>'role'))
          UNION
          SELECT a.after_state->'source_link'->>'record_id'
          UNION
          SELECT l.record_id FROM record_links l
          WHERE NOT EXISTS (SELECT 1 FROM audit s WHERE s.change_id=a.change_id AND s.before_state IS NOT NULL)
          AND (a.base_versions ? l.entity_id OR l.entity_id=a.entity_id OR l.entity_id=a.target_id)
          AND (a.action<>'split' OR a.selected_links ? (l.record_id || '|' || l.role))
        )
      ), '[]'::jsonb) AS records
    FROM recent a ORDER BY a.id DESC`,
    [domains, admin],
  );
}
async function versions(
  db: PoolClient,
  ids: string[],
  base: Record<string, number>,
  kind: Kind,
) {
  const found = (
    await db.query<Entity>(
      "SELECT * FROM entities WHERE id=ANY($1::text[]) ORDER BY id FOR UPDATE",
      [ids],
    )
  ).rows;
  if (found.length !== new Set(ids).size)
    throw new AppError("Ei av oppføringane finst ikkje lenger.");
  for (const e of found) {
    if (!e.active || e.kind !== kind)
      throw new AppError("Oppføringane må vere aktive og av same type.");
    if (base[e.id] !== e.version)
      throw new AppError(
        "Oppføringa er endra sidan du opna skjemaet. Last sida på nytt og vurder endringa.",
        409,
      );
  }
  return found;
}
export async function createProposal(
  input: unknown,
  email: string | null,
  rateKey: string,
) {
  const parsed = proposalInput.safeParse(input);
  if (!parsed.success) throw new AppError(parsed.error.issues[0].message);
  const p = parsed.data;
  const dedupeKey = email
    ? createHash("sha256")
        .update(
          email.toLowerCase() +
            "|" +
            canonicalJson({
              kind: p.kind,
              action: p.action,
              entity_id: p.entity_id,
              target_id: p.target_id,
              payload: p.payload,
              selected_links: p.selected_links,
              base_versions: p.base_versions,
              reason: p.reason,
              evidence: p.evidence,
            }),
        )
        .digest("hex")
    : null;
  const follow = randomBytes(32).toString("hex");
  const followHash = createHash("sha256").update(follow).digest("hex");
  const id = await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    let user: Editor | null = null;
    if (email) user = await actor(db, email, p.kind);
    if (dedupeKey) {
      const existing = (
        await db.query<{ id: string }>(
          "SELECT id FROM changes WHERE dedupe_key=$1",
          [dedupeKey],
        )
      ).rows[0];
      if (existing) return existing.id;
      // Gjenbruk også identiske saker frå før dublettnøkkelen vart innført.
      const legacy = (
        await db.query<{ id: string }>(
          `SELECT id FROM changes WHERE author_id=$1 AND kind=$2 AND action=$3 AND entity_id IS NOT DISTINCT FROM $4 AND target_id IS NOT DISTINCT FROM $5 AND payload=$6::jsonb AND selected_links=$7::jsonb AND base_versions=$8::jsonb AND reason=$9 AND evidence=$10 AND status<>'superseded' ORDER BY (status IN ('live','publishing','queued','published')) DESC,created_at LIMIT 1`,
          [
            user!.id,
            p.kind,
            p.action,
            p.entity_id,
            p.target_id,
            p.payload,
            JSON.stringify(p.selected_links),
            p.base_versions,
            p.reason,
            p.evidence,
          ],
        )
      ).rows[0];
      if (legacy) {
        await db.query("UPDATE changes SET dedupe_key=$2 WHERE id=$1", [
          legacy.id,
          dedupeKey,
        ]);
        return legacy.id;
      }
    }
    if (!user) {
      const bucket = Math.floor(Date.now() / 3600000);
      const key = createHmac(
        "sha256",
        process.env.NEON_AUTH_COOKIE_SECRET || "local-only",
      )
        .update(rateKey)
        .digest("hex");
      const used = (
        await db.query<{ uses: number }>(
          `INSERT INTO rate_limits VALUES ($1,$2,1) ON CONFLICT(key,bucket) DO UPDATE SET uses=rate_limits.uses+1 RETURNING uses`,
          [key, bucket],
        )
      ).rows[0].uses;
      if (used > 5)
        throw new AppError(
          "Du har sendt fleire framlegg på kort tid. Prøv igjen seinare.",
          429,
        );
      await db.query("DELETE FROM rate_limits WHERE bucket<$1", [bucket - 48]);
    }
    const ids = changeEntityIds(p);
    if (ids.length) await versions(db, ids, p.base_versions, p.kind);
    if (p.action === "split") {
      const links = (
        await db.query(
          "SELECT record_id,role FROM record_links WHERE entity_id=$1",
          [p.entity_id],
        )
      ).rows;
      const allowed = new Set(links.map((l) => l.record_id + "|" + l.role));
      if (p.selected_links.some((key) => !allowed.has(key)))
        throw new AppError(
          "Ei av dei valde oppskriftene høyrer ikkje til oppføringa.",
        );
    }
    const out = await db.query<{ id: string }>(
      `INSERT INTO changes(kind,action,entity_id,target_id,payload,selected_links,base_versions,reason,evidence,contact_name,contact_email,wants_credit,author_id,reviewer_id,status,decision,follow_hash,dedupe_key)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13,$14,$15,$16,$17) RETURNING id`,
      [
        p.kind,
        p.action,
        p.entity_id,
        p.target_id,
        p.payload,
        JSON.stringify(p.selected_links),
        p.base_versions,
        p.reason,
        p.evidence,
        p.contact_name,
        p.contact_email,
        p.wants_credit,
        user?.id || null,
        user ? "approved" : "new",
        user ? p.reason : "",
        followHash,
        dedupeKey,
      ],
    );
    await db.query(
      "INSERT INTO audit(change_id,actor_id,event,note) VALUES($1,$2,$3,$4)",
      [
        out.rows[0].id,
        user?.id || null,
        user ? "Direkte redaksjonsendring" : "Framlegg motteke",
        p.reason,
      ],
    );
    return out.rows[0].id;
  });
  return { id, follow };
}
export async function review(
  id: string,
  email: string,
  status: string,
  decision: string,
) {
  if (!["reviewing", "needs_info", "approved", "rejected"].includes(status))
    throw new AppError("Ugyldig avgjerd.");
  if (decision.trim().length < 10)
    throw new AppError("Skriv ei kort fagleg grunngjeving.");
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    const p = (
      await db.query<Proposal>("SELECT * FROM changes WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (!p) throw new AppError("Saka finst ikkje.", 404);
    const user = await actor(db, email, p.kind as Kind);
    if (
      !["new", "reviewing", "needs_info", "approved", "rejected"].includes(
        p.status,
      )
    )
      throw new AppError("Denne avgjerda er allereie teken inn i registeret.");
    if (status === "approved")
      await versions(db, changeEntityIds(p), p.base_versions, p.kind as Kind);
    await db.query(
      "UPDATE changes SET status=$2,decision=$3,reviewer_id=$4 WHERE id=$1",
      [id, status, decision.trim(), user.id],
    );
    await db.query(
      "INSERT INTO audit(change_id,actor_id,event,note) VALUES($1,$2,$3,$4)",
      [id, user.id, status, decision.trim()],
    );
  });
}
async function snapshot(db: PoolClient, ids: string[]) {
  const entities = (
    await db.query<Entity>(
      "SELECT * FROM entities WHERE id=ANY($1::text[]) ORDER BY id",
      [ids],
    )
  ).rows;
  const links = (
    await db.query(
      "SELECT * FROM record_links WHERE entity_id=ANY($1::text[]) ORDER BY record_id,role",
      [ids],
    )
  ).rows;
  return { entities, links };
}
export async function incorporate(id: string, email: string) {
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    const p = (
      await db.query<Proposal>("SELECT * FROM changes WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (p && ["queued", "publishing", "live"].includes(p.status)) {
      await actor(db, email, p.kind, true);
      return;
    }
    if (p && p.status === "failed") {
      await actor(db, email, p.kind, true);
      await db.query(
        "UPDATE publication_batches SET state='retry',error='',updated_at=now() WHERE state='failed' AND revision>=(SELECT publication_revision FROM changes WHERE id=$1)",
        [id],
      );
      return;
    }
    if (!p || p.status !== "approved")
      throw new AppError(
        "Berre godkjende endringar kan takast inn i registeret.",
      );
    const user = await actor(db, email, p.kind as Kind, true);
    const ids = changeEntityIds(p);
    const old = await versions(db, ids, p.base_versions, p.kind as Kind);
    const before = await snapshot(db, ids);
    let newId: string | null = null;
    if (p.action === "create" || p.action === "split") {
      newId = randomUUID();
      await db.query(
        `INSERT INTO entities(id,kind,label,aliases,details,edited,public_path) VALUES($1,$2,$3,$4,$5,true,$6)`,
        [
          newId,
          p.kind,
          p.payload.label,
          JSON.stringify(p.payload.aliases),
          p.payload.details,
          publicPath(p.kind, p.payload.label!, newId),
        ],
      );
    }
    if (newId)
      await db.query(
        "UPDATE changes SET payload=jsonb_set(payload,'{created_entity_id}',to_jsonb($2::text)) WHERE id=$1",
        [id, newId],
      );
    if (p.action === "edit")
      await db.query(
        "UPDATE entities SET label=$2,aliases=$3,details=$4,version=version+1,edited=true WHERE id=$1",
        [
          p.entity_id,
          p.payload.label,
          JSON.stringify(p.payload.aliases),
          p.payload.details,
        ],
      );
    if (p.action === "merge") {
      const target = old.find((e) => e.id === p.target_id)!;
      const sources = old.filter((e) => e.id !== target.id);
      const sourceIds = sources.map((e) => e.id);
      // Ta vare på alle historiske skrivemåtar. Originaltekst ligg urørt i record_links.
      const label = p.payload.merge_sources ? p.payload.label! : target.label;
      const details = p.payload.merge_sources
        ? p.payload.details!
        : target.details;
      const aliases = [
        ...new Set([
          ...target.aliases,
          target.label,
          ...sources.flatMap((e) => [e.label, ...e.aliases]),
          ...(p.payload.merge_sources ? p.payload.aliases || [] : []),
        ]),
      ];
      await db.query(
        "UPDATE record_links SET entity_id=$2 WHERE entity_id=ANY($1::text[])",
        [sourceIds, target.id],
      );
      await db.query(
        "UPDATE entities SET active=false,merged_into=$2,version=version+1,edited=true WHERE id=ANY($1::text[])",
        [sourceIds, target.id],
      );
      await db.query(
        "UPDATE entities SET label=$2,aliases=$3,details=$4,version=version+1,edited=true WHERE id=$1",
        [target.id, label, JSON.stringify(aliases), details],
      );
    }
    if (p.action === "split") {
      for (const key of p.selected_links) {
        const [record, role] = key.split("|");
        const result = await db.query(
          "UPDATE record_links SET entity_id=$4 WHERE record_id=$1 AND role=$2 AND entity_id=$3",
          [record, role, p.entity_id, newId],
        );
        if (result.rowCount !== 1)
          throw new AppError(
            "Ei oppskrift er flytta sidan framlegget vart laga.",
            409,
          );
      }
      await db.query(
        "UPDATE entities SET version=version+1,edited=true WHERE id=$1",
        [p.entity_id],
      );
    }
    for (const e of old)
      if (!e.public_path)
        await db.query("UPDATE entities SET public_path=$2 WHERE id=$1", [
          e.id,
          publicPath(
            e.kind,
            e.id === p.target_id && p.payload.merge_sources
              ? p.payload.label!
              : e.id === p.entity_id && p.action === "edit"
                ? p.payload.label!
                : e.label,
            e.id,
          ),
        ]);
    const after = await snapshot(db, [...ids, ...(newId ? [newId] : [])]);
    const revision = (
      await db.query<{ revision: string }>(
        "UPDATE publication_state SET revision=revision+1 WHERE id=1 RETURNING revision",
      )
    ).rows[0].revision;
    await db.query(
      "UPDATE changes SET status='queued',publication_revision=$2 WHERE id=$1",
      [id, revision],
    );
    await supersedeStale(db, id);
    await db.query(
      "INSERT INTO audit(change_id,actor_id,event,before_state,after_state,note) VALUES($1,$2,$3,$4,$5,$6)",
      [id, user.id, "Register oppdatert", before, after, p.decision],
    );
  });
}
export async function undo(id: string, email: string, reason: string) {
  if (reason.trim().length < 10)
    throw new AppError("Grunngi kvifor avgjerda skal opphevast.");
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(81754291)");
    const p = (
      await db.query<Proposal>("SELECT * FROM changes WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (!p || !["queued", "publishing", "live", "failed"].includes(p.status))
      throw new AppError("Avgjerda kan ikkje opphevast.");
    const user = await actor(db, email, p.kind as Kind, true);
    const a = (
      await db.query(
        "SELECT * FROM audit WHERE change_id=$1 AND event=$2 ORDER BY id DESC LIMIT 1",
        [id, "Register oppdatert"],
      )
    ).rows[0];
    const before = a.before_state as {
        entities: Entity[];
        links: { record_id: string; role: string; entity_id: string }[];
      },
      after = a.after_state as typeof before;
    const current = (
      await db.query<Entity>(
        "SELECT * FROM entities WHERE id=ANY($1::text[]) ORDER BY id FOR UPDATE",
        [after.entities.map((e) => e.id)],
      )
    ).rows;
    if (
      after.entities.some(
        (e) => current.find((c) => c.id === e.id)?.version !== e.version,
      )
    )
      throw new AppError(
        "Seinare endringar byggjer på denne avgjerda. Ho må vurderast manuelt.",
        409,
      );
    const links = (
      await db.query(
        "SELECT record_id,role,entity_id FROM record_links WHERE entity_id=ANY($1::text[])",
        [after.entities.map((e) => e.id)],
      )
    ).rows;
    const key = (l: { record_id: string; role: string; entity_id: string }) =>
      `${l.record_id}|${l.role}|${l.entity_id}`;
    if (
      JSON.stringify(links.map(key).sort()) !==
      JSON.stringify(after.links.map(key).sort())
    )
      throw new AppError(
        "Koplingane er endra seinare; automatisk oppheving er stoppa.",
        409,
      );
    for (const e of before.entities)
      await db.query(
        "UPDATE entities SET label=$2,aliases=$3,details=$4,active=$5,merged_into=$6,version=version+1,edited=true WHERE id=$1",
        [
          e.id,
          e.label,
          JSON.stringify(e.aliases),
          e.details,
          e.active,
          e.merged_into,
        ],
      );
    for (const l of before.links)
      await db.query(
        "UPDATE record_links SET entity_id=$3 WHERE record_id=$1 AND role=$2",
        [l.record_id, l.role, l.entity_id],
      );
    for (const e of after.entities.filter(
      (e) => !before.entities.some((b) => b.id === e.id),
    ))
      await db.query(
        "UPDATE entities SET active=false,version=version+1,edited=true WHERE id=$1",
        [e.id],
      );
    const revision = (
      await db.query<{ revision: string }>(
        "UPDATE publication_state SET revision=revision+1 WHERE id=1 RETURNING revision",
      )
    ).rows[0].revision;
    await db.query(
      "UPDATE changes SET status='undo_queued',publication_revision=$2 WHERE id=$1",
      [id, revision],
    );
    await supersedeStale(db, id);
    await db.query(
      "INSERT INTO audit(change_id,actor_id,event,note) VALUES($1,$2,$3,$4)",
      [id, user.id, "Avgjerd oppheva", reason.trim()],
    );
  });
}
export async function saveEditor(
  email: string,
  input: {
    email: string;
    name: string;
    domains: Kind[];
    sites: EditorialSite[];
    can_publish_folkedans: boolean;
    can_publish: boolean;
    active: boolean;
  },
) {
  await transaction(async (db) => {
    const user = await actor(db, email);
    if (!mayManageEditors(user))
      throw new AppError(
        "Berre administrator for begge redaksjonane kan endre tilgang.",
        403,
      );
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) ||
      !input.name.trim() ||
      input.name.trim().length > 150 ||
      input.email.trim().length > 254
    )
      throw new AppError("Oppgi namn og gyldig e-post.");
    if (
      (input.sites.includes("balladearkivet") && !input.domains.length) ||
      input.domains.some((k) => !["person", "source", "place"].includes(k))
    )
      throw new AppError("Vel minst eitt fagområde.");
    if (
      !input.sites.length ||
      input.sites.length > 2 ||
      new Set(input.sites).size !== input.sites.length ||
      input.sites.some((site) => !editorialSites.includes(site))
    )
      throw new AppError("Vel folkedans.net, Balladearkivet eller begge.");
    if (input.email.trim().toLowerCase() === user.email)
      throw new AppError(
        "Du kan ikkje endre din eigen administratortilgang her.",
      );
    await db.query(
      `INSERT INTO editors(email,name,domains,can_publish,active,sites,can_publish_folkedans) VALUES($1,$2,$3,$4,$5,$6,$7)
 ON CONFLICT(email) DO UPDATE SET name=excluded.name,domains=excluded.domains,can_publish=excluded.can_publish,active=excluded.active,sites=excluded.sites,can_publish_folkedans=excluded.can_publish_folkedans`,
      [
        input.email.trim().toLowerCase(),
        input.name.trim(),
        input.sites.includes("balladearkivet") ? input.domains : [],
        input.sites.includes("balladearkivet") && input.can_publish,
        input.active,
        input.sites,
        input.sites.includes("folkedans") && input.can_publish_folkedans,
      ],
    );
    await db.query("INSERT INTO audit(actor_id,event,note) VALUES($1,$2,$3)", [
      user.id,
      "Redaktørtilgang endra",
      input.email.toLowerCase(),
    ]);
  });
}
export async function publicSnapshot(db: PoolClient) {
  const read = async <T extends import("pg").QueryResultRow>(sql: string) =>
    (await db.query<T>(sql)).rows;
  const entities = await read<Entity>(
    "SELECT * FROM entities WHERE edited ORDER BY id",
  );
  const links = await read<{
    record_url: string;
    role: string;
    entity_id: string;
  }>(
    `SELECT r.url AS record_url,l.role,l.entity_id FROM record_links l JOIN records r ON r.id=l.record_id WHERE l.entity_id<>l.original_entity_id ORDER BY r.url,l.role`,
  );
  const changes = await read<Proposal>(
    "SELECT * FROM changes WHERE status IN ('queued','publishing','live','failed') ORDER BY created_at",
  );
  return {
    schema_version: 1,
    entities: entities.map(
      ({
        id,
        kind,
        label,
        aliases,
        details,
        active,
        merged_into,
        public_path,
      }) => ({
        id,
        kind,
        label,
        aliases,
        details,
        active,
        merged_into,
        public_path,
      }),
    ),
    links,
    decisions: changes.map((p) => ({
      id: p.id,
      entity_ids: changeEntityIds(p),
      reason: p.decision,
      evidence: p.evidence,
      credit: publicCredit(p.contact_name, p.wants_credit),
    })),
  };
}
export async function exportPublic() {
  return transaction(async (db) => {
    await db.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    return publicSnapshot(db);
  });
}

async function supersedeStale(db: PoolClient, replacement: string) {
  const stale = (
    await db.query<{ id: string }>(
      `UPDATE changes c SET status='superseded',superseded_by=$1
 WHERE c.id<>$1 AND c.status='approved' AND EXISTS(SELECT 1 FROM changes replacement, jsonb_object_keys(replacement.base_versions) k WHERE replacement.id=$1 AND c.base_versions ? k) AND EXISTS(SELECT 1 FROM jsonb_each_text(c.base_versions) b JOIN entities e ON e.id=b.key WHERE NOT e.active OR e.version<>b.value::integer) RETURNING c.id`,
      [replacement],
    )
  ).rows;
  for (const p of stale)
    await db.query(
      "INSERT INTO audit(change_id,event,note) VALUES($1,'Framlegg erstatta','Ei nyare avgjerd har endra oppføringa.')",
      [p.id],
    );
}
