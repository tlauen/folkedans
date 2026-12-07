import type { PoolClient } from "pg";
import seed from "../data/kjeldekoplingar.json" with { type: "json" };
export async function seedSourceLinks(db: Pick<PoolClient, "query">) {
  // Aldri oppdater ei kopling som ein redaktør alt har vurdert eller retta.
  await db.query(
    `INSERT INTO source_links(id,record_id,provider,url,scope,status,evidence,note)
    SELECT x.id,x.record_id,x.provider,x.url,x.scope,x.status,x.evidence,x.note
    FROM jsonb_to_recordset($1::jsonb) AS x(id text,record_id text,provider text,url text,scope text,status text,evidence text,note text)
    JOIN records r ON r.id=x.record_id ON CONFLICT DO NOTHING`,
    [JSON.stringify(seed.links)],
  );
}
