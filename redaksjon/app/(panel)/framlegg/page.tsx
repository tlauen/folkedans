import { listChanges, listRecordFeedback } from "@/lib/store";
import { requireEditor } from "@/lib/auth";
import {
  kindNames,
  recordFeedbackMatchesStatus,
  type Kind,
  type RecordFeedbackIssue,
  type RecordFeedbackStatus,
} from "@/lib/domain";
import { PageTitle, ChangeList, Messages } from "@/app/components";
import { reviewRecordFeedback } from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function Cases({
  searchParams,
}: {
  searchParams: Promise<{
    kind?: string;
    status?: string;
    feil?: string;
    lagra?: string;
  }>;
}) {
  const user = await requireEditor();
  const q = await searchParams;
  const kind = q.kind && q.kind in kindNames ? (q.kind as Kind) : undefined;
  const items = (await listChanges(q.status || "open", kind)).filter(
    (p) => user.role === "admin" || user.domains.includes(p.kind),
  );
  const feedbackStatuses: Record<RecordFeedbackStatus, string> = {
    new: "Ny",
    reviewing: "Under vurdering",
    resolved: "Handsama",
    rejected: "Avvist",
    closed: "Lukka",
  };
  const issueNames: Record<RecordFeedbackIssue, string> = {
    title: "Feil på balladetittel",
    tsb: "Feil på TSB-nummer",
    both: "Feil på tittel og TSB-nummer",
    person: "Personopplysningar",
    source: "Kjeldeopplysningar",
    place: "Stadopplysningar",
    other: "Andre bidrag eller tilbakemeldingar",
  };
  const feedback = kind
    ? []
    : (await listRecordFeedback()).filter((item) =>
        recordFeedbackMatchesStatus(item.status, q.status || "open"),
      );
  return (
    <>
      <PageTitle title="Framlegg til vurdering">
        <p>
          Bidrag, endringsframlegg, feilmeldingar og tilbakemeldingar.
        </p>
      </PageTitle>
      <Messages error={q.feil} />
      {q.lagra && (
        <div className="notice" role="status">
          Tilbakemeldinga er oppdatert.
        </div>
      )}
      <nav className="tabs" aria-label="Fagområde">
        <a className={!kind ? "selected" : ""} href="/framlegg">
          Alle
        </a>
        {Object.entries(kindNames).map(([k, n]) => (
          <a
            className={kind === k ? "selected" : ""}
            key={k}
            href={"/framlegg?kind=" + k}
          >
            {n}
          </a>
        ))}
      </nav>
      <form className="toolbar">
        <input type="hidden" name="kind" value={kind || ""} />
        <label>
          Status
          <select name="status" defaultValue={q.status || "open"}>
            <option value="open">Opne saker</option>
            <option value="all">Alle, også ferdige saker</option>
            <option value="new">Nye</option>
            <option value="reviewing">Under vurdering</option>
            <option value="needs_info">Treng dokumentasjon</option>
            <option value="approved">Godkjende</option>
            <option value="queued">Ventar på publisering</option>
            <option value="publishing">Blir publiserte</option>
            <option value="live">Publiserte i Balladearkivet</option>
            <option value="failed">Publisering feila</option>
            <option value="superseded">Erstatta av nyare endring</option>
            <option value="reverted">Oppheva</option>
            <option value="rejected">Avvist</option>
            <option value="resolved">Tilbakemelding handsama</option>
            <option value="closed">Tilbakemelding lukka</option>
          </select>
        </label>
        <button className="secondary">Vis</button>
      </form>
      {items.length || !feedback.length ? (
        <ChangeList items={items} />
      ) : (
        <p className="muted">Ingen endringsframlegg i denne visinga.</p>
      )}
      {!kind && (
        <section aria-labelledby="arkivmeldingar">
          <h2 id="arkivmeldingar">Bidrag og tilbakemeldingar om oppskrifter</h2>
          {feedback.length ? (
            feedback.map((item) => (
              <article className="card" key={item.id}>
                <p className="eyebrow">
                  {issueNames[item.issue]} · {feedbackStatuses[item.status]}
                </p>
                <h3>
                  <a href={"https://folkedans.net" + item.record_url}>
                    {item.record_title}
                  </a>
                </h3>
                <p>
                  BIN {item.record_bin} · TSB {item.record_tsb}
                </p>
                <h4>Forklaring</h4>
                <p className="preserve-lines">{item.reason}</p>
                {item.evidence && (
                  <>
                    <h4>Dokumentasjon og kjelder</h4>
                    <p className="preserve-lines">{item.evidence}</p>
                  </>
                )}
                {(item.contact_name || item.contact_email) && (
                  <p>
                    Kontakt: {item.contact_name || "Namn ikkje oppgitt"}
                    {item.contact_email && <> · {item.contact_email}</>}
                  </p>
                )}
                {item.decision && (
                  <p>
                    <strong>Redaksjonsmerknad:</strong> {item.decision}
                  </p>
                )}
                <form action={reviewRecordFeedback} className="stack">
                  <input type="hidden" name="id" value={item.id} />
                  <label>
                    Status
                    <select name="status" defaultValue={item.status}>
                      {Object.entries(feedbackStatuses).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Redaksjonsmerknad (må grunngjevast ved handsaming eller
                    avvising)
                    <textarea
                      name="decision"
                      maxLength={5000}
                      defaultValue={item.decision}
                      rows={2}
                    />
                  </label>
                  <button className="secondary">Lagre status</button>
                </form>
                <small>
                  Motteken{" "}
                  {new Date(item.created_at).toLocaleString("nn-NO", {
                    timeZone: "Europe/Oslo",
                  })}
                </small>
              </article>
            ))
          ) : (
            <div className="notice">
              <p>Ingen slike meldingar i denne visinga.</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
