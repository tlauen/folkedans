"use client";
import { useId, useState } from "react";
import DetailFields from "@/app/detail-fields";
import { useRouter } from "next/navigation";
import { detailsFields, type Entity } from "@/lib/domain";
import { sendProposal } from "@/app/actions";
type LinkInfo = {
  entity_id: string;
  entity_label: string;
  record_id: string;
  role: string;
  raw: string;
  title: string;
  url: string;
};
export default function MergeForm({
  entities,
  links,
}: {
  entities: Entity[];
  links: LinkInfo[];
}) {
  const router = useRouter();
  const labelId = useId();
  const [targetId, setTargetId] = useState(entities[0].id),
    [label, setLabel] = useState(entities[0].label),
    [details, setDetails] = useState(entities[0].details),
    [reason, setReason] = useState(""),
    [evidence, setEvidence] = useState(""),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const target = entities.find((e) => e.id === targetId)!;
  const sources = entities.filter((e) => e.id !== targetId);
  const aliases = [
    ...new Set(entities.flatMap((e) => [e.label, ...e.aliases])),
  ];
  function choose(e: Entity) {
    setTargetId(e.id);
    setLabel(e.label);
    setDetails(e.details);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!review) {
      setReview(true);
      return;
    }
    setBusy(true);
    try {
      const result = await sendProposal(
        {
          kind: "place",
          action: "merge",
          entity_id: sources[0].id,
          target_id: targetId,
          payload: {
            label,
            aliases: [],
            details,
            merge_sources: sources.map((e) => e.id),
          },
          selected_links: [],
          base_versions: Object.fromEntries(
            entities.map((e) => [e.id, e.version]),
          ),
          reason,
          evidence,
          contact_name: "",
          contact_email: "",
          wants_credit: false,
        },
        true,
      );
      if (result.ok) router.push("/framlegg/" + result.value.id);
      else setError(result.error);
    } catch {
      setError("Samanslåinga kunne ikkje lagrast. Prøv igjen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="editor-form" onSubmit={submit}>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ol className="steps" aria-label="Steg">
        <li aria-current={!review ? "step" : undefined}>1. Felles oppføring</li>
        <li aria-current={review ? "step" : undefined}>
          2. Sjå over samanslåinga
        </li>
      </ol>
      {!review ? (
        <>
          <fieldset>
            <legend>Kva oppføring skal behaldast?</legend>
            <p>
              Lenkja til denne oppføringa blir behalden. Alle valde oppskrifter
              blir knytte til henne.
            </p>
            {entities.map((e) => (
              <div className="merge-choice" key={e.id}>
                <label className="check">
                  <input
                    type="radio"
                    name="target"
                    value={e.id}
                    checked={e.id === targetId}
                    onChange={() => choose(e)}
                  />
                  <span>
                    <strong>{e.label}</strong>
                    <small>
                      {Object.entries(e.details)
                        .filter(([, v]) => v)
                        .map(
                          ([k, v]) =>
                            (detailsFields.place.find(
                              ([key]) => key === k,
                            )?.[1] || k) +
                            ": " +
                            v,
                        )
                        .join(" · ")}
                    </small>
                    <small>Originalformer: {e.aliases.join(" · ")}</small>
                  </span>
                </label>
                <small>
                  {links.filter((l) => l.entity_id === e.id).length}{" "}
                  oppskriftskoplingar
                </small>
              </div>
            ))}
          </fieldset>
          <fieldset>
            <legend>Felles stadopplysningar</legend>
            <p>
              Opplysningane nedanfor erstattar opplysningane i oppføringa som
              blir behalden. Byter du oppføring ovanfor, blir felta henta frå
              henne.
            </p>
            <label htmlFor={labelId}>
              Namn på staden
              <input
                id={labelId}
                aria-describedby={labelId + "-help"}
                required
                maxLength={300}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <p className="hint" id={labelId + "-help"}>
              Namnet som skal visast i registeret, til dømes «Austad». Kommune,
              distrikt og fylke har eigne felt. Dei gamle namneformene blir
              tekne vare på.
            </p>
            <DetailFields kind="place" value={details} onChange={setDetails} />

            <details>
              <summary>
                Namneformer som blir tekne vare på ({aliases.length})
              </summary>
              <ul>
                {aliases.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </details>
          </fieldset>
          <fieldset>
            <legend>Fagleg grunnlag</legend>
            <label>
              Kvifor er dette same stad?
              <span className="hint">
                Forklar kva som viser at dei valde oppføringane viser til éin
                stad. Nemn gjerne skilnader i skrivemåte eller geografiske
                opplysningar. Minst ti teikn.
              </span>
              <textarea
                required
                minLength={10}
                maxLength={10000}
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <label>
              Dokumentasjon og kjelder
              <span className="hint">
                Valfritt. Kjeldene som underbyggjer samanslåinga, til dømes ei
                lokalhistorisk bok med sidetal eller ei lenkje til eit kart
                eller ein katalog.
              </span>
              <textarea
                maxLength={10000}
                rows={3}
                value={evidence}
                onChange={(e) => setEvidence(e.target.value)}
              />
            </label>
          </fieldset>
        </>
      ) : (
        <section className="card">
          <h2>Sjå over samanslåinga</h2>
          <p>
            <strong>
              {entities.length} oppføringar blir samla til {label}.
            </strong>
          </p>
          <p>
            {sources.map((e) => e.label).join(" · ")} blir knytte til oppføringa
            «{target.label}».
          </p>
          <dl>
            {detailsFields.place.map(
              ([key, title]) =>
                details[key] && (
                  <div key={key}>
                    <dt>{title}</dt>
                    <dd>{details[key]}</dd>
                  </div>
                ),
            )}
            <dt>Grunngjeving</dt>
            <dd className="preserve">{reason}</dd>
            <dt>Dokumentasjon</dt>
            <dd className="preserve">{evidence || "Ikkje oppgitt"}</dd>
          </dl>
          <p>
            {links.length} oppskriftskoplingar og {aliases.length} namneformer
            blir tekne vare på. Originalteksten blir ikkje endra.
          </p>
          <p>
            Avgjerda blir lagra som godkjend. Ingen oppføringar blir endra før
            samanslåinga blir teken inn i redaksjonsregisteret frå saka.
          </p>
        </section>
      )}
      <details className="card">
        <summary>
          Sjå alle oppskrifter og originaltekst ({links.length})
        </summary>
        <ul>
          {links.map((l) => (
            <li key={l.record_id + "|" + l.role}>
              <a
                href={"https://folkedans.net" + l.url}
                target="_blank"
                rel="noreferrer"
              >
                {l.title}
              </a>
              <small>
                {l.entity_label} · Originaltekst: {l.raw}
              </small>
            </li>
          ))}
        </ul>
      </details>
      <div className="actions">
        {review && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setReview(false)}
          >
            ← Endre opplysningar
          </button>
        )}
        <button className="primary" disabled={busy}>
          {busy
            ? "Lagrar …"
            : review
              ? "Lagre redaksjonsavgjerd"
              : "Sjå over samanslåinga →"}
        </button>
      </div>
    </form>
  );
}
