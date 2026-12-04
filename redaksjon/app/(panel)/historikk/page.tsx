import { requireEditor } from "@/lib/auth";
import { historyLog } from "@/lib/store";
import { PageTitle } from "@/app/components";
function recipeTitle(record: { title: string; url: string }) {
  const number = /\/oppskrift(\d+)\//.exec(record.url)?.[1];
  return record.title + (number ? ` · oppskrift ${number}` : "");
}
export const dynamic = "force-dynamic";
export default async function History() {
  const user = await requireEditor("balladearkivet");
  const log = await historyLog(user.domains, user.role === "admin");
  return (
    <>
      <PageTitle title="Historikk for Balladearkivet">
        <p>
          Avgjerder, publisering og lydendringar som kan etterprøvast. Dei siste 100
          hendingane.
        </p>
      </PageTitle>
      <ol className="history">
        {log.map((e) => (
          <li key={e.id}>
            <div className="history-heading">
              <strong>
                {e.event}
                {e.label && <span className="history-label"> · {e.label}</span>}
              </strong>
              <time dateTime={new Date(e.created_at).toISOString()}>
                {new Date(e.created_at).toLocaleString("nn-NO", {
                  timeZone: "Europe/Oslo",
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>
            <div className="history-meta">
              <span>{e.name || "Bidragsytar"}</span>
              {e.change_id && (
                <a href={"/framlegg/" + e.change_id}>Opne saka →</a>
              )}
            </div>
            {e.records.length > 0 && (
              <div className="history-records">
                <span className="history-caption">
                  {e.records.length === 1
                    ? "Oppskrift:"
                    : `${e.records.length} oppskrifter:`}
                </span>{" "}
                {e.records.slice(0, 2).map((r, i) => (
                  <span key={r.id}>
                    {i > 0 && " · "}
                    <a href={"https://folkedans.net" + r.url}>
                      {recipeTitle(r)}
                    </a>
                  </span>
                ))}
                {e.records.length > 2 && (
                  <details>
                    <summary>Sjå alle {e.records.length} oppskriftene</summary>
                    <ul>
                      {e.records.map((r) => (
                        <li key={r.id}>
                          <a href={"https://folkedans.net" + r.url}>
                            {recipeTitle(r)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
            {e.note && (
              <details className="history-note">
                <summary>Grunngjeving og merknad</summary>
                <p className="preserve-lines">{e.note}</p>
              </details>
            )}
          </li>
        ))}
      </ol>
      {!log.length && <p>Ingen hendingar enno.</p>}
    </>
  );
}
