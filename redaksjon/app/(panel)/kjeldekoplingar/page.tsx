import { requireEditor } from "@/lib/auth";
import { mayEdit, mayPublish } from "@/lib/domain";
import {
  sourceLinkRecords,
  sourceLinkHistory,
  sourceStatuses,
  type SourceLink,
  type SourceRecord,
} from "@/lib/source-links";
import { updateSourceLink } from "@/app/source-link-actions";
import { PageTitle, Messages } from "@/app/components";
export const dynamic = "force-dynamic";
function LinkForm({
  record,
  link,
  publish,
}: {
  record: SourceRecord;
  link?: SourceLink;
  publish: boolean;
}) {
  return (
    <form action={updateSourceLink} className="source-link-form">
      <input type="hidden" name="id" value={link?.id || ""} />
      <input type="hidden" name="record_id" value={record.id} />
      <input type="hidden" name="bin" value={record.metadata.bin} />
      <input type="hidden" name="version" value={link?.version || 0} />
      <label>
        Lenkje til SAMLA eller Digitalarkivet
        <input
          name="url"
          type="url"
          required
          maxLength={2000}
          defaultValue={link?.url}
          placeholder="https://samla.no/viewer/…"
        />
      </label>
      <div className="source-link-choices">
        <label>
          Lenkja viser til
          <select name="scope" defaultValue={link?.scope || "page"}>
            <option value="page">Bestemt side</option>
            <option value="manuscript">Heile manuskriptet</option>
          </select>
        </label>
        <label>
          Vurdering
          <select name="status" defaultValue={link?.status || "suggested"}>
            <option value="suggested">Til gjennomgang</option>
            {publish && (
              <>
                <option value="approved">Sjekka av redaksjonen</option>
                <option value="rejected">Avvist – skjul offentleg</option>
              </>
            )}
          </select>
        </label>
      </div>
      <label>
        Merknad til lesaren
        <textarea
          name="note"
          maxLength={3000}
          rows={2}
          defaultValue={link?.note}
          placeholder="Til dømes: Oppskrifta held fram på neste side."
        />
      </label>
      <button className="primary">
        {link ? "Lagre vurdering og lenkje" : "Legg til kjeldekopling"}
      </button>
    </form>
  );
}
export default async function Sources({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    provider?: string;
    page?: string;
    historikk?: string;
    feil?: string;
    lagra?: string;
  }>;
}) {
  const user = await requireEditor("balladearkivet"),
    p = await searchParams;
  const status = [
    "all",
    "linked",
    "unlinked",
    "suggested",
    "approved",
    "rejected",
  ].includes(p.status || "")
    ? p.status!
    : p.q
      ? "all"
      : "linked";
  const provider = ["SAMLA", "Digitalarkivet"].includes(p.provider || "")
    ? p.provider!
    : "";
  const page = Math.max(1, Number.parseInt(p.page || "1", 10) || 1);
  const data = await sourceLinkRecords(p.q || "", status, provider, page);
  const edit = mayEdit(user, "source"),
    publish = mayPublish(user, "source");
  const history =
    p.historikk && data.records.some((r) => r.id === p.historikk)
      ? await sourceLinkHistory(p.historikk)
      : [];
  const pageUrl = (n: number) =>
    "/kjeldekoplingar?" +
    new URLSearchParams({ q: p.q || "", status, provider, page: String(n) });
  return (
    <>
      <PageTitle title="Kjeldekoplingar">
        <p>
          Kontroller oppskriftene mot dei digitaliserte manuskripta i SAMLA og
          Digitalarkivet. Du kan rette framlegga og leggje til lenkjer du finn
          sjølv.
        </p>
      </PageTitle>
      <Messages error={p.feil} saved={p.lagra} />
      <p className="notice">
        Framlegga byggjer på manuskriptsignatur og katalogførte sidetal. Dei er
        ikkje kontrollerte linje for linje. Alle koplingar utan status «Avvist»
        blir viste offentleg. Dei som ikkje er godkjende, er merkte «Ikkje
        sjekka av eit menneske». Lesarrøyster endrar ikkje den redaksjonelle
        vurderinga. Ei lenkje til heile manuskriptet er merkt særskilt.
        Rettingar slår gjennom ved neste sidelasting.
      </p>
      <p>
        {data.stats.map((s) => (
          <span className="source-stat" key={s.status}>
            {sourceStatuses[s.status as keyof typeof sourceStatuses]}:{" "}
            <strong>{s.n}</strong>{" "}
          </span>
        ))}
      </p>
      <form className="search-form">
        <label htmlFor="source-q">
          Finn oppskrift etter tittel, BIN, TSB, songar, innsamlar eller kjelde
        </label>
        <input id="source-q" type="search" name="q" defaultValue={p.q} />
        <div className="actions">
          <label>
            Vis
            <select name="status" defaultValue={status}>
              <option value="linked">Alle med kopling</option>
              <option value="suggested">Til gjennomgang</option>
              <option value="approved">Godkjende</option>
              <option value="rejected">Avviste</option>
              <option value="unlinked">Utan kopling</option>
              <option value="all">Alle oppskrifter</option>
            </select>
          </label>
          <label>
            Kjeldeteneste
            <select name="provider" defaultValue={provider}>
              <option value="">Begge</option>
              <option>SAMLA</option>
              <option>Digitalarkivet</option>
            </select>
          </label>
          <button>Søk</button>
        </div>
      </form>
      <p>
        {data.count} oppskrifter · side {data.page} av {data.lastPage}. Vel
        «Alle oppskrifter» eller «Utan kopling» for å leggje til ei ny lenkje.
      </p>
      <div className="source-records">
        {data.records.map((r) => (
          <section className="card" key={r.id} id={"bin-" + r.metadata.bin}>
            <h2>
              <a href={"https://folkedans.net" + r.url}>
                {r.title} · oppskrift{" "}
                {r.url.match(/oppskrift(\d+)/)?.[1] || r.metadata.bin}
              </a>
            </h2>
            <p>
              BIN {r.metadata.bin} · TSB {r.metadata.tsb} · {r.metadata.singer}
            </p>
            <p>
              <strong>Kjeldetilvising i Balladearkivet:</strong>{" "}
              {r.metadata.reference || "Ikkje oppgitt"}
            </p>
            {r.links.map((link) => (
              <details className="source-link" key={link.id}>
                <summary>
                  {link.provider} ·{" "}
                  {link.scope === "page"
                    ? "Bestemt side"
                    : "Heile manuskriptet"}{" "}
                  <span className="pill">{sourceStatuses[link.status]}</span>
                </summary>
                <p>
                  <a href={link.url} target="_blank" rel="noreferrer">
                    Sjå kjelda i {link.provider} ↗
                  </a>{" "}
                  ·{" "}
                  <a
                    href={"https://folkedans.net" + r.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Sjå oppskrifta ↗
                  </a>
                </p>
                <p>{link.evidence}</p>
                <p>
                  Lesarrøyster for denne lenkja: Ja {link.up || 0} · Nei{" "}
                  {link.down || 0}
                </p>
                {edit && (publish || link.status !== "approved") ? (
                  <LinkForm record={r} link={link} publish={publish} />
                ) : (
                  <p>{link.note}</p>
                )}
              </details>
            ))}
            {edit && (
              <details className="source-link">
                <summary>Legg til ei kjeldekopling</summary>
                <LinkForm record={r} publish={publish} />
              </details>
            )}
            <p>
              <a
                href={
                  "/kjeldekoplingar?" +
                  new URLSearchParams({
                    q: r.metadata.bin,
                    status: "all",
                    historikk: r.id,
                  })
                }
              >
                Sjå endringshistorikk
              </a>
            </p>
            {p.historikk === r.id && (
              <div>
                <h3>Endringshistorikk</h3>
                {!history.length ? (
                  <p>Ingen redaksjonelle endringar enno.</p>
                ) : (
                  history.map((h) => (
                    <details key={h.id}>
                      <summary>
                        {new Date(h.created_at).toLocaleString("nn-NO", {
                          timeZone: "Europe/Oslo",
                        })}{" "}
                        · {h.name}
                      </summary>
                      <p>{h.note}</p>
                      <pre className="source-history">
                        {JSON.stringify(
                          { før: h.before_state, etter: h.after_state },
                          null,
                          2,
                        )}
                      </pre>
                    </details>
                  ))
                )}
              </div>
            )}
          </section>
        ))}
      </div>
      {!data.count && (
        <p>Ingen treff. Prøv eit anna søk eller vel «Alle oppskrifter».</p>
      )}
      <nav className="actions" aria-label="Sider med kjeldekoplingar">
        {data.page > 1 && <a href={pageUrl(data.page - 1)}>← Førre side</a>}
        {data.page < data.lastPage && (
          <a href={pageUrl(data.page + 1)}>Neste side →</a>
        )}
      </nav>
    </>
  );
}
