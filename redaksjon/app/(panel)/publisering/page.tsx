import { requireEditor } from "@/lib/auth";
import { listChanges } from "@/lib/store";
import {
  recentPublications,
  reconcilePublication,
  hasPendingPublication,
} from "@/lib/publication";
import { PageTitle, ChangeList } from "@/app/components";
import PublicationRefresh from "@/app/publication-refresh";
export const dynamic = "force-dynamic";
export default async function Publish() {
  const user = await requireEditor("balladearkivet");
  await reconcilePublication();
  const allowed = (await listChanges("open")).filter(
    (p) => user.role === "admin" || user.domains.includes(p.kind),
  );
  const ready = allowed.filter((p) => p.status === "approved"),
    working = allowed.filter((p) =>
      [
        "queued",
        "publishing",
        "failed",
        "undo_queued",
        "undo_publishing",
      ].includes(p.status),
    );
  const batches = await recentPublications(),
    pending = await hasPendingPublication();
  return (
    <>
      <PageTitle title="Publiser til Balladearkivet">
        <p>
          Opne ei godkjend sak og vel «Publiser til Balladearkivet». Systemet
          ordnar bygging, kontroll og utlegging automatisk.
        </p>
      </PageTitle>
      <PublicationRefresh active={pending} />
      {pending && (
        <p className="notice" role="status">
          Publisering er bestilt. Ho startar automatisk når publiseringsjobben
          køyrer. Dette kan ta nokre minutt. Statusen her blir oppdatert
          automatisk.
        </p>
      )}
      <h2>Klar til publisering</h2>
      {ready.length ? (
        <ChangeList items={ready} />
      ) : (
        <p>Ingen godkjende endringar ventar på at du bestiller publisering.</p>
      )}
      <h2>Under publisering</h2>
      {working.length ? (
        <ChangeList items={working} />
      ) : (
        <p>Ingen endringar er i publiseringskøen.</p>
      )}
      {!!batches.length && (
        <section>
          <h2>Siste publiseringar</h2>
          <ul className="history">
            {batches.map((b) => (
              <li key={b.id}>
                <strong>
                  {b.state === "live"
                    ? "Publisert i Balladearkivet"
                    : b.state === "failed"
                      ? "Publisering feila"
                      : b.state === "retry"
                        ? "Vent på nytt forsøk"
                        : "Bygging og kontroll"}
                </strong>
                <p>
                  {new Date(b.created_at).toLocaleString("nn-NO", {
                    timeZone: "Europe/Oslo",
                  })}
                  {b.live_at &&
                    " · Stadfesta ute " +
                      new Date(b.live_at).toLocaleString("nn-NO", {
                        timeZone: "Europe/Oslo",
                      })}
                </p>
                {b.error && <p>{b.error}</p>}
                <a
                  href={
                    "https://github.com/tlauen/folkedans/actions/runs/" +
                    b.run_id
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Sjå framdrift
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
