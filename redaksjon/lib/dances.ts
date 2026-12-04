import { randomUUID, createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { rows, transaction } from "./db.ts";
import { AppError } from "./store.ts";
import { mayAccessSite, mayPublishMelodies, type Editor } from "./domain.ts";
import {
  categoryInput,
  cleanDanceData,
  readDanceCsv,
  type DanceData,
} from "./dance-input.ts";
import { sourceKey } from "./dance-seed.ts";
export type DanceRow = {
  id: string;
  category: string;
  data: DanceData;
  version: number;
  active: boolean;
};
export type DanceProposal = {
  id: string;
  row_id: string | null;
  category: string;
  action: string;
  data: DanceData;
  base: DanceData;
  base_version: number;
  source: string;
  status: string;
  reason: string;
  decision: string;
  created_at: string;
};
async function actor(db: PoolClient, email: string, publish = false) {
  const user = (
    await db.query<Editor>(
      "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
      [email],
    )
  ).rows[0];
  if (
    !user ||
    !mayAccessSite(user, "folkedans") ||
    (publish && !mayPublishMelodies(user))
  )
    throw new AppError("Du har ikkje tilgang til denne handlinga.", 403);
  return user;
}
export async function danceRows(category?: string) {
  return rows<DanceRow>(
    "SELECT * FROM dance_rows WHERE active AND ($1::text IS NULL OR category=$1) ORDER BY category,data->>'Namn',id",
    [category || null],
  );
}
export async function danceRow(id: string) {
  return (
    (await rows<DanceRow>("SELECT * FROM dance_rows WHERE id=$1", [id]))[0] ||
    null
  );
}
export async function danceProposals() {
  return rows<DanceProposal>(
    "SELECT * FROM dance_proposals WHERE status='new' ORDER BY created_at,id LIMIT 200",
  );
}
export async function danceSources() {
  return rows<{
    category: string;
    enabled: boolean;
    last_sync: string | null;
    error: string;
  }>(
    "SELECT category,enabled,last_sync,error FROM dance_sources ORDER BY category",
  );
}
export async function proposeDance(
  email: string,
  input: {
    row_id?: string;
    category: string;
    data: unknown;
    reason: string;
    base_version?: number;
    action?: string;
    request_key?: string;
  },
) {
  const category = categoryInput.parse(input.category);
  if (!input.reason.trim() || input.reason.length > 2000)
    throw new AppError("Skriv ei kort grunngjeving.");
  return transaction(async (db) => {
    const user = await actor(db, email);
    if (input.request_key && !/^[a-f0-9-]{36}$/i.test(input.request_key))
      throw new AppError("Ugyldig innsendingsnøkkel.");
    const dedupe = input.request_key
      ? `editor:${user.id}:${input.request_key}`
      : null;
    if (dedupe) {
      const previous = (
        await db.query(
          "SELECT id FROM dance_proposals WHERE dedupe=$1 AND author_id=$2",
          [dedupe, user.id],
        )
      ).rows[0];
      if (previous) return previous.id;
    }

    const before = input.row_id
      ? (
          await db.query<DanceRow>(
            "SELECT * FROM dance_rows WHERE id=$1 AND active FOR UPDATE",
            [input.row_id],
          )
        ).rows[0]
      : null;
    if (input.row_id && (!before || before.version !== input.base_version))
      throw new AppError("Rada er endra. Last sida på nytt.", 409);
    let data: DanceData;
    try {
      data = cleanDanceData(input.data, before?.data);
    } catch (e) {
      throw new AppError(e instanceof Error ? e.message : "Ugyldige felt.");
    }
    const id = randomUUID();
    const submitted = await db.query(
      `INSERT INTO dance_proposals(id,row_id,category,action,data,base,base_version,source,reason,author_id,dedupe) VALUES($1,$2,$3,$4,$5,$6,$7,'editor',$8,$9,$10) ON CONFLICT(dedupe) DO NOTHING RETURNING id`,
      [
        id,
        before?.id || null,
        category,
        before ? (input.action === "delete" ? "delete" : "edit") : "create",
        JSON.stringify(data),
        JSON.stringify(before?.data || {}),
        before?.version || 0,
        input.reason.trim(),
        user.id,
        dedupe,
      ],
    );
    return (
      submitted.rows[0]?.id ||
      (
        await db.query("SELECT id FROM dance_proposals WHERE dedupe=$1", [
          dedupe,
        ])
      ).rows[0].id
    );
  });
}
export async function decideDance(
  email: string,
  id: string,
  status: string,
  decision: string,
  target?: string,
) {
  if (!["approved", "rejected"].includes(status) || decision.length > 2000)
    throw new AppError("Ugyldig avgjerd.");
  await transaction(async (db) => {
    const user = await actor(db, email, true);
    const p = (
      await db.query<DanceProposal>(
        "SELECT * FROM dance_proposals WHERE id=$1 AND status='new' FOR UPDATE",
        [id],
      )
    ).rows[0];
    if (!p) throw new AppError("Framlegget er alt handsama.", 409);
    let rowId = p.row_id;
    if (status === "approved") {
      // Imported unrecognised rows may be explicitly linked after a rename/page correction.
      if (!rowId && target) {
        const [targetId, targetVersion] = target.split("~");
        const t = (
          await db.query<DanceRow>(
            "SELECT * FROM dance_rows WHERE id=$1 AND category=$2 AND active FOR UPDATE",
            [targetId, p.category],
          )
        ).rows[0];
        if (!t) throw new AppError("Vel ei kjend rad frå rett liste.");
        if (t.version !== Number(targetVersion))
          throw new AppError(
            "Måloppføringa er endra. Last framlegget på nytt før samanslåing.",
            409,
          );
        rowId = t.id;
        for (const [key, value] of Object.entries(p.data))
          if (
            t.data[key] !== undefined &&
            t.data[key] !== value &&
            decision.trim().length < 3
          )
            throw new AppError(
              "Skriv ei grunngjeving for samanslåinga og dei nye verdiane.",
            );
        await db.query(
          "UPDATE dance_rows SET data=data||$2::jsonb,version=version+1 WHERE id=$1",
          [rowId, JSON.stringify(p.data)],
        );
      } else if (rowId) {
        const current = (
          await db.query<DanceRow>(
            "SELECT * FROM dance_rows WHERE id=$1 FOR UPDATE",
            [rowId],
          )
        ).rows[0];
        if (!current || !current.active)
          throw new AppError("Rada er sletta eller endra.", 409);
        if (p.action === "delete") {
          if (current.version !== p.base_version)
            throw new AppError(
              "Rada er endra sidan slettingsframlegget. Vurder eit nytt framlegg.",
              409,
            );
          await db.query(
            "UPDATE dance_rows SET active=false,version=version+1 WHERE id=$1",
            [rowId],
          );
        } else {
          const patch: DanceData = {};
          for (const [k, v] of Object.entries(p.data)) {
            if (v === (p.base[k] ?? "")) continue;
            if (
              current.data[k] !== undefined &&
              current.data[k] !== p.base[k] &&
              current.data[k] !== v
            )
              throw new AppError(
                "Konflikt i " +
                  k +
                  ". Oppdater rada med eit nytt framlegg; dette framlegget kan avvisast.",
                409,
              );
            patch[k] = v;
          }
          await db.query(
            "UPDATE dance_rows SET data=data||$2::jsonb,category=$3,version=version+1 WHERE id=$1",
            [rowId, JSON.stringify(patch), p.category],
          );
        }
      } else {
        rowId = randomUUID();
        await db.query(
          "INSERT INTO dance_rows(id,category,data) VALUES($1,$2,$3)",
          [rowId, p.category, JSON.stringify(p.data)],
        );
      }
      if (p.source === "google" && rowId)
        await db.query(
          "UPDATE dance_imports SET row_id=$3 WHERE category=$1 AND source_key=(SELECT split_part(dedupe,':',2) FROM dance_proposals WHERE id=$2)",
          [p.category, id, rowId],
        );
    }
    await db.query(
      "UPDATE dance_proposals SET status=$2,decision=$3,reviewer_id=$4,reviewed_at=now() WHERE id=$1",
      [id, status, decision.trim(), user.id],
    );
    await db.query(
      "INSERT INTO audit(actor_id,event,before_state,after_state,note) VALUES($1,$2,$3,$4,$5)",
      [
        user.id,
        status === "approved"
          ? "Listeframlegg godkjent"
          : "Listeframlegg avvist",
        JSON.stringify({ proposal_id: id, row_id: p.row_id, data: p.base }),
        JSON.stringify({
          proposal_id: id,
          row_id: rowId,
          category: p.category,
          data: p.data,
          status,
        }),
        decision || p.reason,
      ],
    );
  });
}
export async function syncDanceSource(
  category: string,
  fetcher: typeof fetch = fetch,
) {
  const source = (
    await rows<{ url: string; enabled: boolean }>(
      "SELECT url,enabled FROM dance_sources WHERE category=$1",
      [categoryInput.parse(category)],
    )
  )[0];
  if (!source?.enabled) return { added: 0 };
  try {
    const response = await fetcher(source.url, {
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error("Google svarte HTTP " + response.status);
    const incoming = readDanceCsv(await response.text());
    if (incoming.length < 1)
      throw Error("Google-lista er tom. Ingen rader er endra.");
    const added = await transaction(async (db) => {
      const locked = (
        await db.query(
          "SELECT enabled FROM dance_sources WHERE category=$1 FOR UPDATE",
          [category],
        )
      ).rows[0];
      if (!locked?.enabled) return 0;
      const old = (
        await db.query<{
          source_key: string;
          row_id: string | null;
          baseline: DanceData;
          missing: boolean;
          generation: number;
        }>("SELECT * FROM dance_imports WHERE category=$1", [category])
      ).rows;
      const seen = new Set<string>();
      const externalIds = new Set<string>();
      let added = 0;
      for (const data of incoming) {
        const explicit = (data.ID || "").trim();
        if (explicit && externalIds.has(explicit))
          throw Error(
            "Google-lista har dupliserte rad-ID-ar. Ingen import er lagra.",
          );
        if (explicit) externalIds.add(explicit);
        const exact = sourceKey(data);
        const candidates = old.filter(
          (o) =>
            sourceKey(o.baseline) === exact ||
            (explicit && o.baseline.ID === explicit),
        );
        // Without a stable external ID, only an exact match or a unique unchanged
        // name/book/page may be associated automatically. Other changes require review.
        const same = old.filter((o) =>
          ["Namn", "Kjelde", "Sidetal"].every((k) => o.baseline[k] === data[k]),
        );
        const match =
          candidates.length === 1
            ? candidates[0]
            : same.length === 1
              ? same[0]
              : undefined;
        const key =
          match?.source_key ||
          (explicit
            ? "id-" + createHash("sha256").update(explicit).digest("hex")
            : exact);
        if (seen.has(key))
          throw Error(
            "Google-lista har tvitydige eller dupliserte rader. Ingen import er lagra.",
          );
        seen.add(key);
        if (match && sourceKey(match.baseline) === exact && !match.missing)
          continue;
        const before = match?.row_id
          ? (
              await db.query<DanceRow>("SELECT * FROM dance_rows WHERE id=$1", [
                match.row_id,
              ])
            ).rows[0]
          : undefined;
        const stateHash = createHash("sha256")
          .update((match?.missing ? "returned:" : "") + exact)
          .digest("hex");
        const dedupe =
          category +
          ":" +
          key +
          ":" +
          ((match?.generation || 0) + 1) +
          "-" +
          stateHash;
        const r = await db.query(
          `INSERT INTO dance_proposals(row_id,category,action,data,base,base_version,source,dedupe,reason) VALUES($1,$2,$3,$4,$5,$6,'google',$7,$8) ON CONFLICT(dedupe) DO NOTHING`,
          [
            match?.row_id || null,
            category,
            before ? "edit" : "create",
            JSON.stringify(data),
            JSON.stringify(match?.baseline || {}),
            before?.version || 0,
            dedupe,
            match
              ? "Endra i Google"
              : "Ny eller endra Google-rad. Kontroller om ho høyrer til ei eksisterande oppføring.",
          ],
        );
        added += r.rowCount || 0;
        await db.query(
          `INSERT INTO dance_imports(category,source_key,row_id,baseline,missing) VALUES($1,$2,$3,$4,false) ON CONFLICT(category,source_key) DO UPDATE SET baseline=excluded.baseline,missing=false,generation=dance_imports.generation+1`,
          [category, key, match?.row_id || null, JSON.stringify(data)],
        );
      }
      for (const o of old)
        if (!seen.has(o.source_key) && !o.missing) {
          if (o.row_id) {
            const before = (
              await db.query<DanceRow>("SELECT * FROM dance_rows WHERE id=$1", [
                o.row_id,
              ])
            ).rows[0];
            if (before?.active) {
              const r = await db.query(
                `INSERT INTO dance_proposals(row_id,category,action,data,base,base_version,source,dedupe,reason) VALUES($1,$2,'delete',$3,$3,$4,'google',$5,'Rada finst ikkje lenger i Google. Kan òg skuldast namneendring; vurder før sletting.') ON CONFLICT DO NOTHING`,
                [
                  o.row_id,
                  category,
                  JSON.stringify(before.data),
                  before.version,
                  category +
                    ":" +
                    o.source_key +
                    ":missing-" +
                    (o.generation + 1),
                ],
              );
              added += r.rowCount || 0;
            }
          }
          await db.query(
            "UPDATE dance_imports SET missing=true,generation=generation+1 WHERE category=$1 AND source_key=$2",
            [category, o.source_key],
          );
        }
      await db.query(
        "UPDATE dance_sources SET last_sync=now(),error='' WHERE category=$1",
        [category],
      );
      return added;
    });
    return { added };
  } catch (e) {
    await rows(
      "UPDATE dance_sources SET error=$2 WHERE category=$1 RETURNING category",
      [
        category,
        e instanceof Error ? e.message.slice(0, 250) : "Innlesinga feila.",
      ],
    );
    throw new AppError(
      "Google-innlesinga feila. Førre godkjende data er bevarte.",
    );
  }
}
export async function linkDanceMelody(
  email: string,
  rowId: string,
  groupId: string,
  remove = false,
) {
  await transaction(async (db) => {
    const user = await actor(db, email, true);
    if (
      !(
        await db.query("SELECT id FROM dance_rows WHERE id=$1 AND active", [
          rowId,
        ])
      ).rows[0] ||
      !(
        await db.query("SELECT id FROM melody_tracks WHERE group_id=$1", [
          groupId,
        ])
      ).rows[0]
    )
      throw new AppError("Vel ei kjend rad og ein kjend melodi.");
    if (remove)
      await db.query(
        "DELETE FROM dance_melody_links WHERE row_id=$1 AND group_id=$2",
        [rowId, groupId],
      );
    else
      await db.query(
        "INSERT INTO dance_melody_links VALUES($1,$2) ON CONFLICT DO NOTHING",
        [rowId, groupId],
      );
    await db.query(
      "INSERT INTO audit(actor_id,event,after_state) VALUES($1,$2,$3)",
      [
        user.id,
        remove ? "Melodikopling fjerna" : "Melodi knytt til listerad",
        JSON.stringify({ row_id: rowId, group_id: groupId }),
      ],
    );
  });
}
export async function publicDances() {
  const snapshot = await transaction(async (db) => ({
    sources: (
      await db.query(
        "SELECT category AS key FROM dance_sources ORDER BY category",
      )
    ).rows,
    rows: (
      await db.query(
        "SELECT id,category,data FROM dance_rows WHERE active ORDER BY category,data->>'Namn',id",
      )
    ).rows,
    links: (
      await db.query(
        "SELECT l.* FROM dance_melody_links l JOIN dance_rows r ON r.id=l.row_id AND r.active WHERE EXISTS(SELECT 1 FROM melody_tracks t WHERE t.group_id=l.group_id AND t.active_revision IS NOT NULL AND t.superseded_by IS NULL) ORDER BY row_id,group_id",
      )
    ).rows,
    tracks: (
      await db.query(
        `SELECT t.id,t.title,t.variant,t.group_id,t.tempo,t.beat_unit,t.instrument,t.source_label,t.source_url,COALESCE(NULLIF(t.contributor,''),e.name,'') AS contributor,t.generation,v.id AS revision,v.xml,v.content_hash FROM melody_tracks t JOIN melody_versions v ON v.id=t.active_revision AND v.status='approved' LEFT JOIN editors e ON e.id=v.created_by WHERE t.superseded_by IS NULL ORDER BY t.id`,
      )
    ).rows,
  }));
  return {
    ...snapshot,
    revision: createHash("sha256")
      .update(JSON.stringify(snapshot))
      .digest("hex"),
  };
}
export async function danceHistory() {
  return rows<{
    id: string;
    event: string;
    note: string;
    created_at: string;
    name: string | null;
    before_state: { data?: DanceData } | null;
    after_state: { row_id?: string; data?: DanceData } | null;
  }>(
    "SELECT a.id,a.event,a.note,a.created_at,e.name,a.before_state,a.after_state FROM audit a LEFT JOIN editors e ON e.id=a.actor_id WHERE a.event IN ('Listeframlegg godkjent','Listeframlegg avvist','Melodi knytt til listerad','Melodikopling fjerna','Google-innlesing slått på','Google-innlesing slått av') ORDER BY a.id DESC LIMIT 100",
  );
}
export async function setGoogleEnabled(
  email: string,
  category: string,
  enabled: boolean,
) {
  await transaction(async (db) => {
    const user = await actor(db, email, true);
    await db.query("UPDATE dance_sources SET enabled=$2 WHERE category=$1", [
      categoryInput.parse(category),
      enabled,
    ]);
    await db.query("INSERT INTO audit(actor_id,event,note) VALUES($1,$2,$3)", [
      user.id,
      enabled ? "Google-innlesing slått på" : "Google-innlesing slått av",
      category,
    ]);
  });
}

export async function dancePublicationStatus() {
  const live = (
    await rows<{ live_revision: string; live_at: string | null }>(
      "SELECT live_revision,live_at FROM dance_publication_state WHERE id=1",
    )
  )[0];
  const snapshot = await publicDances();
  return { ...live, pending: live?.live_revision !== snapshot.revision };
}
export async function recordDancePublication(revision: string, commit: string) {
  if (!/^[a-f0-9]{64}$/.test(revision) || !/^[a-f0-9]{40}$/.test(commit))
    throw new AppError("Ugyldig publiseringsidentitet.");
  await rows(
    "UPDATE dance_publication_state SET live_revision=$1,live_at=now(),commit_sha=$2 WHERE id=1 RETURNING id",
    [revision, commit],
  );
}
