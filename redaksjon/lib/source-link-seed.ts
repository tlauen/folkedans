import type { PoolClient } from "pg";
import seed from "../data/kjeldekoplingar.json" with { type: "json" };
import repairs from "../data/migrations/20261207-source-link-series-repairs.json" with { type: "json" };
export async function seedSourceLinks(db: Pick<PoolClient, "query">) {
  // Rett berre identifiserte, urørte importframlegg frå serie H.
  // Ei lagring frå redaktør aukar versjonen og blir aldri rørt her.
  const removed = await db.query(
    `DELETE FROM source_links s USING jsonb_to_recordset($1::jsonb) AS old(id text,record_id text,url text)
     WHERE s.id=old.id AND s.record_id=old.record_id AND s.url=old.url
       AND s.status='suggested' AND s.version=1 AND s.note='' RETURNING s.*`,
    [JSON.stringify(repairs)],
  );
  // Seinare import overskriv aldri ei redaksjonell vurdering eller retting.
  await db.query(
    `INSERT INTO source_links(id,record_id,provider,url,scope,status,evidence,note)
    SELECT x.id,x.record_id,x.provider,x.url,x.scope,x.status,x.evidence,x.note
    FROM jsonb_to_recordset($1::jsonb) AS x(id text,record_id text,provider text,url text,scope text,status text,evidence text,note text)
    JOIN records r ON r.id=x.record_id ON CONFLICT DO NOTHING`,
    [JSON.stringify(seed.links)],
  );
  for (const before of removed.rows) {
    const corrected = seed.links.find(
      (link) =>
        link.record_id === before.record_id &&
        link.provider === "Digitalarkivet",
    );
    if (!corrected)
      throw Error("Manglar retta kjeldeframlegg: " + before.record_id);
    const after = (
      await db.query(
        "SELECT * FROM source_links WHERE record_id=$1 AND url=$2",
        [before.record_id, corrected.url],
      )
    ).rows[0];
    await db.query(
      "INSERT INTO audit(event,note,before_state,after_state) VALUES($1,$2,$3,$4)",
      [
        "Kjeldeframlegg retta ved seriekontroll",
        "Retta automatisk framlegg frå registerbok (serie H) til notatbok (serie F). Ingen redaksjonell vurdering er endra.",
        { source_link: before },
        { source_link: after },
      ],
    );
  }
}
