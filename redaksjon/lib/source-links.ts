import { randomUUID } from "node:crypto";
import { rows, transaction } from "./db.ts";
import { AppError } from "./store.ts";
import { mayEdit, mayPublish, type Editor } from "./domain.ts";
export const sourceStatuses = {
  suggested: "Til gjennomgang",
  approved: "Godkjent",
  rejected: "Avvist",
};
export type SourceLink = {
  id: string;
  record_id: string;
  provider: string;
  url: string;
  scope: string;
  status: keyof typeof sourceStatuses;
  evidence: string;
  note: string;
  version: number;
  target_revision: number;
  up?: number;
  down?: number;
};
export type SourceRecord = {
  id: string;
  title: string;
  url: string;
  metadata: {
    bin: string;
    tsb: string;
    singer: string;
    collector: string;
    reference: string;
    raw: string;
  };
  links: SourceLink[];
};
export function sourceUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new AppError(
      "Skriv ei fullstendig lenkje til SAMLA eller Digitalarkivet.",
    );
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    throw new AppError(
      "Bruk ei vanleg https-lenkje utan innloggingsopplysningar.",
    );
  const provider =
    ["samla.no", "viewer.samla.no"].includes(url.hostname) &&
    /^\/viewer\/(?:image|metadata|fullscreen|toc|piresolver)(?:\/|$)/.test(
      url.pathname,
    )
      ? "SAMLA"
      : url.hostname === "media.digitalarkivet.no" &&
          /^\/(?:db\/contents\/\d+|view\/\d+\/\d+|[a-z]{2}\d+)(?:\/|$)/.test(
            url.pathname,
          )
        ? "Digitalarkivet"
        : null;
  if (!provider)
    throw new AppError(
      "Lenkja må gå til eit manuskript eller ei biletside i SAMLA eller Digitalarkivet.",
    );
  if (url.href.length > 2000) throw new AppError("Lenkja er for lang.");
  return { url: url.href, provider };
}
export async function sourceLinkRecords(
  q: string,
  status: string,
  provider: string,
  page: number,
) {
  const where = `WHERE ($1='' OR concat_ws(' ',r.title,r.metadata->>'bin',r.metadata->>'tsb',r.metadata->>'singer',r.metadata->>'collector',r.metadata->>'reference') ILIKE $2)
    AND ($3='all' OR ($3='unlinked' AND NOT EXISTS(SELECT 1 FROM source_links s WHERE s.record_id=r.id))
      OR EXISTS(SELECT 1 FROM source_links s WHERE s.record_id=r.id AND ($3='linked' OR s.status=$3) AND ($4='' OR s.provider=$4)))
    AND ($4='' OR EXISTS(SELECT 1 FROM source_links s WHERE s.record_id=r.id AND s.provider=$4))`;
  const params = [
    q.slice(0, 200),
    "%" + q.slice(0, 200) + "%",
    status,
    provider,
  ];
  const total = (
    await rows<{ n: string }>(
      `SELECT count(*) AS n FROM records r ${where}`,
      params,
    )
  )[0];
  const count = Number(total.n),
    lastPage = Math.max(1, Math.ceil(count / 50)),
    current = Math.max(1, Math.min(page, lastPage));
  const records = await rows<SourceRecord>(
    `SELECT r.id,r.title,r.url,r.metadata,COALESCE((SELECT jsonb_agg(to_jsonb(s)||jsonb_build_object('up',(SELECT count(*) FROM source_link_votes v WHERE v.link_id=s.id AND v.target_revision=s.target_revision AND v.rating='yes'),'down',(SELECT count(*) FROM source_link_votes v WHERE v.link_id=s.id AND v.target_revision=s.target_revision AND v.rating='no')) ORDER BY s.provider,s.id) FROM source_links s WHERE s.record_id=r.id),'[]'::jsonb) AS links FROM records r ${where} ORDER BY r.metadata->>'bin',r.id LIMIT 50 OFFSET $5`,
    [...params, (current - 1) * 50],
  );
  const stats = await rows<{ status: string; n: string }>(
    "SELECT status,count(*) AS n FROM source_links GROUP BY status",
  );
  return { records, count, page: current, lastPage, stats };
}
export async function publicSourceLinks(bin: string) {
  if (!/^\d{4}$/.test(bin)) throw new AppError("Ugyldig BIN.");
  return rows<{
    id: string;
    revision: number;
    url: string;
    provider: string;
    scope: string;
    note: string;
    reviewed: boolean;
    up: number;
    down: number;
  }>(
    `SELECT s.id,s.target_revision AS revision,s.url,s.provider,s.scope,s.note,(s.status='approved') AS reviewed,
       COALESCE(v.up,0)::int AS up,COALESCE(v.down,0)::int AS down
     FROM source_links s JOIN records r ON r.id=s.record_id
     LEFT JOIN LATERAL(SELECT count(*) FILTER(WHERE rating='yes') AS up,count(*) FILTER(WHERE rating='no') AS down
       FROM source_link_votes WHERE link_id=s.id AND target_revision=s.target_revision) v ON true
     WHERE r.metadata->>'bin'=$1 AND s.status IN ('suggested','approved') ORDER BY s.provider,s.id`,
    [bin],
  );
}
export async function saveSourceLink(
  email: string,
  input: {
    id: string;
    record_id: string;
    version: number;
    url: string;
    scope: string;
    status: string;
    note: string;
  },
) {
  const link = sourceUrl(input.url);
  if (
    !["page", "manuscript"].includes(input.scope) ||
    !Object.hasOwn(sourceStatuses, input.status)
  )
    throw new AppError("Vel gyldig lenkjetype og status.");
  if (
    !Number.isSafeInteger(input.version) ||
    input.version < 0 ||
    input.note.length > 3000
  )
    throw new AppError("Ugyldig versjon eller for lang merknad.");
  return transaction(async (db) => {
    const user = (
      await db.query<Editor>(
        "SELECT * FROM editors WHERE email=$1 AND active FOR SHARE",
        [email],
      )
    ).rows[0];
    if (!user || !mayEdit(user, "source"))
      throw new AppError("Du treng tilgang til kjelder i Balladearkivet.", 403);
    if (input.status !== "suggested" && !mayPublish(user, "source"))
      throw new AppError(
        "Du treng publiseringsrett for kjelder for å godkjenne eller avvise.",
        403,
      );
    const record = (
      await db.query<{ title: string; metadata: { bin: string } }>(
        "SELECT title,metadata FROM records WHERE id=$1 FOR UPDATE",
        [input.record_id],
      )
    ).rows[0];
    if (!record) throw new AppError("Oppskrifta finst ikkje.", 404);
    const before = input.id
      ? (
          await db.query<SourceLink>(
            "SELECT * FROM source_links WHERE id=$1 FOR UPDATE",
            [input.id],
          )
        ).rows[0]
      : null;
    if (
      input.id &&
      (!before ||
        before.record_id !== input.record_id ||
        before.version !== input.version)
    )
      throw new AppError("Koplinga er endra. Last sida på nytt.", 409);
    if (before?.status === "approved" && !mayPublish(user, "source"))
      throw new AppError(
        "Berre redaktørar med publiseringsrett kan endre ei godkjend kopling.",
        403,
      );
    if (!input.id && input.version !== 0)
      throw new AppError("Last sida på nytt.", 409);
    const duplicate = (
      await db.query(
        "SELECT id FROM source_links WHERE record_id=$1 AND url=$2 AND id<>$3",
        [input.record_id, link.url, input.id],
      )
    ).rows[0];
    if (duplicate)
      throw new AppError("Denne lenkja er alt lagra på oppskrifta.", 409);
    const id = input.id || randomUUID();
    const evidence =
      before && before.url === link.url && before.scope === input.scope
        ? before.evidence
        : before
          ? "Lenkja eller sidetypen er retta av redaktør. Tidlegare grunnlag ligg i historikken."
          : "Lagt til av redaktør.";
    const after = (
      await db.query<SourceLink>(
        `INSERT INTO source_links(id,record_id,provider,url,scope,status,note,evidence) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT(id) DO UPDATE SET provider=$3,url=$4,scope=$5,status=$6,note=$7,evidence=$8,target_revision=CASE WHEN source_links.url<>$4 OR source_links.scope<>$5 THEN source_links.target_revision+1 ELSE source_links.target_revision END,version=source_links.version+1,updated_at=now() RETURNING *`,
        [
          id,
          input.record_id,
          link.provider,
          link.url,
          input.scope,
          input.status,
          input.note.trim(),
          evidence,
        ],
      )
    ).rows[0];
    await db.query(
      "INSERT INTO audit(actor_id,event,note,before_state,after_state) VALUES($1,$2,$3,$4,$5)",
      [
        user.id,
        "Kjeldekopling endra",
        record.title +
          " · BIN " +
          record.metadata.bin +
          " · " +
          sourceStatuses[after.status],
        { source_link: before },
        { source_link: after },
      ],
    );
    return record.metadata.bin;
  });
}
export async function sourceLinkHistory(record: string) {
  return rows<{
    id: string;
    event: string;
    note: string;
    created_at: string;
    name: string;
    before_state: unknown;
    after_state: unknown;
  }>(
    `SELECT a.id,a.event,a.note,a.created_at,COALESCE(e.name,'Automatisk innhenting') AS name,a.before_state,a.after_state FROM audit a LEFT JOIN editors e ON e.id=a.actor_id WHERE a.after_state->'source_link'->>'record_id'=$1 ORDER BY a.created_at DESC,a.id DESC LIMIT 20`,
    [record],
  );
}
