import { requireEditor } from "@/lib/auth";
import { mayPublishMelodies } from "@/lib/domain";
import { pendingMelodyFeedback } from "@/lib/melodies";
import { PageTitle, Messages } from "@/app/components";
import { decideMelodyFeedback } from "@/app/melody-actions";
import ListProposals from "./list-proposals";
export default async function Pending({
  searchParams,
}: {
  searchParams: Promise<{ side?: string; feil?: string; lagra?: string }>;
}) {
  const user = await requireEditor("folkedans");
  const q = await searchParams;
  const page = Math.max(1, Math.min(1000000, Math.floor(Number(q.side)) || 1));
  const { items, hasNext } = await pendingMelodyFeedback(page);
  return (
    <>
      <PageTitle title="Framlegg til folkedans.net">
        <p>
          Uhandsama tilbakemeldingar om melodiar, tempo og skandering. Dei
          eldste står først.
        </p>
      </PageTitle>
      <Messages error={q.feil} saved={q.lagra} />
      <ListProposals canPublish={mayPublishMelodies(user)} />
      <h2>Tilbakemeldingar om avspeling</h2>
      {!items.length && (
        <p>
          {page === 1
            ? "Ingen uhandsama framlegg."
            : "Ingen fleire framlegg på denne sida."}
        </p>
      )}
      {items.map((f) => (
        <article className="card" key={f.id}>
          <h2>
            <a
              href={
                "/melodiar/" +
                f.track_id +
                "?preview=" +
                encodeURIComponent(f.revision)
              }
            >
              {f.title}
              {f.variant ? " · " + f.variant : ""}
            </a>
          </h2>
          <p>
            <strong>
              {f.scansion ? `Skandering · vers ${f.scansion.verse}` : "Melodi"}
            </strong>{" "}
            ·{" "}
            {f.rating === "wrong"
              ? "Meld feil"
              : f.rating === "right"
                ? "Verkar rett"
                : "Tempoforslag"}
            {f.tempo !== null ? ` · ${f.tempo} slag/min` : ""}
          </p>
          <p>
            Ved {(f.scansion?.beat ?? f.beat).toFixed(2)} firedelsslag ·{" "}
            <time dateTime={new Date(f.created_at).toISOString()}>
              {new Date(f.created_at).toLocaleString("nn-NO", {
                timeZone: "Europe/Oslo",
              })}
            </time>
          </p>
          <p className="preserve-lines">{f.comment}</p>
          <details>
            <summary>Versjonen meldinga gjeld</summary>
            <p className="preserve-lines">
              {f.scansion?.revision ?? f.revision}
            </p>
          </details>
          {mayPublishMelodies(user) && (
            <form action={decideMelodyFeedback} className="editor-form">
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="track_id" value={f.track_id} />
              <input
                type="hidden"
                name="return_to"
                value="/folkedans/framlegg"
              />
              <label>
                Status
                <select name="status" defaultValue="new">
                  <option value="new">Ny</option>
                  <option value="resolved">Følgd opp</option>
                  <option value="rejected">Avvist</option>
                </select>
              </label>
              <label>
                Redaksjonsnotat
                <textarea name="decision" maxLength={2000} />
              </label>
              <button>Lagre vurdering</button>
            </form>
          )}
        </article>
      ))}
      <nav aria-label="Sider med framlegg">
        {page > 1 && <a href={"?side=" + (page - 1)}>← Førre side</a>}{" "}
        {hasNext && <a href={"?side=" + (page + 1)}>Neste side →</a>}
      </nav>
    </>
  );
}
