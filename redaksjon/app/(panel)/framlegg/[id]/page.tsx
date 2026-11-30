import { notFound } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { getChange, getEntity, entityLinks, auditLog } from "@/lib/store";
import {
  changeEntityIds,
  kindNames,
  statuses,
  mayEdit,
  mayPublish,
  detailsFields,
} from "@/lib/domain";
import { PageTitle, Messages } from "@/app/components";
import { decide, takeIntoRegister, undoDecision } from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function Case({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ feil?: string; lagra?: string }>;
}) {
  const user = await requireEditor(),
    { id } = await params,
    q = await searchParams,
    p = await getChange(id);
  if (!p || !mayEdit(user, p.kind)) notFound();
  const entity = p.entity_id ? await getEntity(p.entity_id) : null,
    target = p.target_id ? await getEntity(p.target_id) : null,
    links = (
      await Promise.all(changeEntityIds(p).map((id) => entityLinks(id)))
    ).flat(),
    log = await auditLog(id);
  const mergedEntities =
    p.action === "merge"
      ? (
          await Promise.all(changeEntityIds(p).map((id) => getEntity(id)))
        ).filter((e) => e !== null)
      : [];
  return (
    <>
      <a href="/framlegg">← Alle framlegg</a>
      <PageTitle
        eyebrow={kindNames[p.kind] + " · " + statuses[p.status]}
        title={
          p.action === "merge"
            ? "Slå saman oppføringar"
            : p.action === "split"
              ? "Del ei oppføring"
              : p.payload.label || "Ny oppføring"
        }
      >
        <p>
          Sak {p.id.slice(0, 8)} ·{" "}
          {p.author_id ? "Redaksjonsendring" : "Innmeldt framlegg"}
        </p>
      </PageTitle>
      <Messages error={q.feil} saved={q.lagra} />
      <div className="comparison">
        <section className="card">
          <h2>Dagens opplysningar</h2>
          <h3>{entity?.label || "Ny oppføring"}</h3>
          {p.payload.merge_sources && (
            <ul>
              {mergedEntities.map((e) => (
                <li key={e.id}>
                  <strong>{e.label}</strong>
                  <small>{e.aliases.join(" · ")}</small>
                </li>
              ))}
            </ul>
          )}
          {entity && (
            <>
              <p>{entity.aliases.join(" · ")}</p>
              <dl>
                {detailsFields[p.kind].map(
                  ([k, l]) =>
                    entity.details[k] && (
                      <div key={k}>
                        <dt>{l}</dt>
                        <dd>{entity.details[k]}</dd>
                      </div>
                    ),
                )}
              </dl>
            </>
          )}
        </section>
        <section className="card">
          <h2>Framlegget</h2>
          <h3>
            {p.action === "merge" && !p.payload.merge_sources
              ? target?.label
              : p.payload.label}
          </h3>
          {p.action === "merge" && !p.payload.merge_sources ? (
            <p>
              {entity?.label} blir knytt til {target?.label}. Namneformer og
              oppskriftskoplingar blir tekne vare på.
            </p>
          ) : (
            <>
              <p>{p.payload.aliases?.join(" · ")}</p>
              <dl>
                {detailsFields[p.kind].map(
                  ([k, l]) =>
                    p.payload.details?.[k] && (
                      <div key={k}>
                        <dt>{l}</dt>
                        <dd>{p.payload.details?.[k]}</dd>
                      </div>
                    ),
                )}
              </dl>
            </>
          )}
        </section>
      </div>
      <section className="card">
        <h2>Grunnlag og verknad</h2>
        <p className="preserve-lines">{p.reason}</p>
        {p.evidence && (
          <>
            <h3>Kjelder</h3>
            <p className="preserve-lines">{p.evidence}</p>
          </>
        )}
        <p>
          {p.action === "split" ? p.selected_links.length : links.length}{" "}
          oppskriftskoplingar er med i vurderinga. Original ordlyd blir bevart.
        </p>
        <details>
          <summary>Sjå oppskrifter og råtekst</summary>
          <ul>
            {links.map((l) => (
              <li key={l.record_id + l.role}>
                <a
                  href={"https://folkedans.net" + l.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {l.title}
                </a>{" "}
                — {l.raw}
              </li>
            ))}
          </ul>
        </details>
      </section>
      {!p.author_id && (
        <section className="card">
          <h2>Bidragsytar og kontakt</h2>
          <p>
            {p.contact_name || "Namn ikkje oppgitt"} ·{" "}
            {p.contact_email ? (
              <a href={"mailto:" + p.contact_email}>{p.contact_email}</a>
            ) : (
              "E-post ikkje oppgitt"
            )}
          </p>
          <p>
            {p.wants_credit
              ? "Ønskjer offentleg kreditering med namn."
              : "Har ikkje valt offentleg kreditering."}{" "}
            E-post blir ikkje eksportert.
          </p>
        </section>
      )}
      {!["published", "reverted"].includes(p.status) && (
        <form action={decide} className="card stack">
          <h2>Di faglege vurdering</h2>
          <input type="hidden" name="id" value={p.id} />
          <label>
            Grunngjeving
            <textarea
              name="decision"
              required
              minLength={10}
              defaultValue={p.decision}
              rows={4}
            />
            <small>
              Ved godkjenning blir denne grunngjevinga med i publiseringspakken.
              Ikkje ta med private kontaktopplysningar.
            </small>
          </label>
          <div className="actions">
            <button name="status" value="approved">
              Godkjenn framlegget
            </button>
            <button className="secondary" name="status" value="needs_info">
              Be om dokumentasjon
            </button>
            <button className="secondary" name="status" value="reviewing">
              Ta til vurdering
            </button>
            <button className="secondary" name="status" value="rejected">
              Avvis framlegget
            </button>
          </div>
        </form>
      )}
      {p.status === "approved" && mayPublish(user, p.kind) && (
        <section className="card">
          <h2>Ta inn i redaksjonsregisteret</h2>
          <p>
            Dette oppdaterer registeret i panelet. Den offentlege nettstaden
            blir oppdatert gjennom ei eiga publiseringspakke.
          </p>
          <form action={takeIntoRegister}>
            <input type="hidden" name="id" value={p.id} />
            <button>Ta inn godkjend endring</button>
          </form>
        </section>
      )}
      {p.status === "published" && mayPublish(user, p.kind) && (
        <details className="card">
          <summary>Opphev avgjerda</summary>
          <p>
            Oppheving blir stoppa dersom seinare endringar byggjer på denne
            avgjerda.
          </p>
          <form action={undoDecision} className="stack">
            <input type="hidden" name="id" value={p.id} />
            <label>
              Grunngjeving
              <textarea name="reason" minLength={10} required />
            </label>
            <button className="secondary">Opphev avgjerda</button>
          </form>
        </details>
      )}
      <section>
        <h2>Historikk</h2>
        <ol className="history">
          {log.map((a) => (
            <li key={a.id}>
              <strong>{statuses[a.event] || a.event}</strong>
              <p>
                {a.name || "Bidragsytar"} ·{" "}
                {new Date(a.created_at).toLocaleString("nn-NO")}
              </p>
              <p className="preserve-lines">{a.note}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
