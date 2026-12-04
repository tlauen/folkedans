import { requireEditor } from "@/lib/auth";
import { danceHistory } from "@/lib/dances";
import { melodyHistory } from "@/lib/melodies";
import { PageTitle } from "@/app/components";
const statuses: Record<string, string> = {
  new: "Ny",
  resolved: "Følgd opp",
  rejected: "Avvist",
};
export default async function History() {
  await requireEditor("folkedans");
  const [log, lists] = await Promise.all([melodyHistory(), danceHistory()]);
  return (
    <>
      <PageTitle title="Historikk for folkedans.net">
        <p>
          Noteopplastingar, godkjenningar, tempoendringar og vurderte
          tilbakemeldingar. Dei siste 100 hendingane.
        </p>
      </PageTitle>
      <h2>Listeendringar og melodikoplingar</h2>
      <ol className="history">
        {lists.map((e) => (
          <li key={e.id}>
            <strong>
              {e.event}
              {e.after_state?.data?.Namn && " · " + e.after_state.data.Namn}
            </strong>
            <p>
              {e.name || "Redaksjonen"} ·{" "}
              {new Date(e.created_at).toLocaleString("nn-NO", {
                timeZone: "Europe/Oslo",
              })}
            </p>
            <p>{e.note}</p>
            {e.after_state?.row_id && (
              <p>
                <a href={"/folkedans/lister/" + e.after_state.row_id}>
                  Opne rada →
                </a>
              </p>
            )}
            {e.after_state?.data && (
              <dl>
                {Object.entries(e.after_state.data)
                  .filter(([k, v]) => v !== (e.before_state?.data?.[k] || ""))
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd className="preserve-lines">
                        {e.before_state?.data?.[k] || "Tomt"} → {v || "Tomt"}
                      </dd>
                    </div>
                  ))}
              </dl>
            )}
          </li>
        ))}
      </ol>
      {!lists.length && <p>Ingen listeendringar enno.</p>}
      <h2>Notar og avspeling</h2>
      <ol className="history">
        {log.map((e) => (
          <li key={e.id}>
            <div className="history-heading">
              <strong>
                {e.event}
                {e.title && (
                  <span className="history-label">
                    {" "}
                    · {e.title}
                    {e.variant ? " · " + e.variant : ""}
                  </span>
                )}
              </strong>
              <time dateTime={new Date(e.created_at).toISOString()}>
                {new Date(e.created_at).toLocaleString("nn-NO", {
                  timeZone: "Europe/Oslo",
                })}
              </time>
            </div>
            <div className="history-meta">
              <span>{e.name || "Redaksjonen"}</span>
              {e.track_id && (
                <a
                  href={
                    "/melodiar/" +
                    e.track_id +
                    (e.after_state?.revision
                      ? "?preview=" + encodeURIComponent(e.after_state.revision)
                      : "")
                  }
                >
                  Opne melodien →
                </a>
              )}
            </div>
            {e.before_state?.scansion && (
              <p>Skandering · vers {e.before_state.scansion.verse}</p>
            )}
            {e.after_state?.status && (
              <p>
                Status:{" "}
                {statuses[e.before_state?.status || ""] ||
                  e.before_state?.status}{" "}
                → {statuses[e.after_state.status] || e.after_state.status}
              </p>
            )}
            {e.event === "Standardtempo endra" && (
              <p>
                {e.before_state?.tempo} → {e.after_state?.tempo} slag/min
              </p>
            )}
            {(e.note || e.after_state?.decision) && (
              <p className="preserve-lines">
                {e.note || e.after_state?.decision}
              </p>
            )}
          </li>
        ))}
      </ol>
      {!log.length && <p>Ingen hendingar enno.</p>}
    </>
  );
}
