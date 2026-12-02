"use client";
import { useId, useState } from "react";
import DetailFields from "./detail-fields";
import { useRouter } from "next/navigation";
import { sendProposal, sendRecordFeedback } from "./actions";
import {
  detailsFields,
  editableDetails,
  kindNames,
  roleNames,
  type Entity,
  type Kind,
  type RecordFeedbackIssue,
} from "@/lib/domain";
type RecordLink = {
  record_id: string;
  role: string;
  raw: string;
  title: string;
  url: string;
};
type FeedbackRecord = {
  id: string;
  title: string;
  bin: string;
  tsb: string;
};
const feedbackIssueNames: Record<RecordFeedbackIssue, string> = {
  title: "Balladetittelen",
  tsb: "TSB-nummeret",
  both: "Både balladetittelen og TSB-nummeret",
  person: "Personopplysningar",
  source: "Kjeldeopplysningar",
  place: "Stadopplysningar",
  other: "Andre bidrag eller tilbakemeldingar",
};
export default function ProposalForm({
  entity,
  kind,
  direct = false,
  initialEvidence = "",
  links = [],
  recordFeedback,
}: {
  entity?: Entity;
  kind: Kind;
  direct?: boolean;
  initialEvidence?: string;
  links?: RecordLink[];
  recordFeedback?: FeedbackRecord;
}) {
  const router = useRouter();
  const labelId = useId();
  const [step, setStep] = useState(1),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [action, setAction] = useState(entity ? "edit" : "create"),
    [target, setTarget] = useState<Entity | null>(null),
    [results, setResults] = useState<Entity[]>([]);
  const [label, setLabel] = useState(entity?.label || ""),
    [aliases, setAliases] = useState(entity?.aliases.join("\n") || ""),
    [details, setDetails] = useState<Record<string, string>>(
      editableDetails(kind, entity?.details || {}),
    ),
    [selected, setSelected] = useState<string[]>([]),
    [reason, setReason] = useState(""),
    [evidence, setEvidence] = useState(initialEvidence),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [credit, setCredit] = useState(false),
    [issue, setIssue] = useState<RecordFeedbackIssue>("other"),
    [submitted, setSubmitted] = useState(false);
  async function search(q: string) {
    try {
      const response = await fetch(
        "/api/oppforingar?kind=" + kind + "&q=" + encodeURIComponent(q),
      );
      if (!response.ok) throw Error();
      setResults(await response.json());
    } catch {
      setError("Søket er mellombels utilgjengeleg. Prøv igjen.");
    }
  }
  function input() {
    if (recordFeedback)
      return {
        record_id: recordFeedback.id,
        issue,
        reason,
        evidence,
        contact_name: name,
        contact_email: email,
      };
    return {
      kind,
      action,
      entity_id: entity?.id || null,
      target_id: action === "merge" ? target?.id || null : null,
      payload: {
        label,
        aliases: aliases
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        details,
      },
      selected_links: action === "split" ? selected : [],
      base_versions: {
        ...(entity ? { [entity.id]: entity.version } : {}),
        ...(action === "merge" && target
          ? { [target.id]: target.version }
          : {}),
      },
      reason,
      evidence,
      contact_name: name,
      contact_email: email,
      wants_credit: credit,
    };
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (step === 1) {
      if (action === "merge" && !target) {
        setError("Vel oppføringa som skal behaldast.");
        return;
      }
      if (action === "split" && !selected.length) {
        setError("Vel minst éi oppskrift som skal flyttast.");
        return;
      }
      setStep(2);
      return;
    }
    setBusy(true);
    try {
      if (recordFeedback) {
        const result = await sendRecordFeedback(input());
        if (result.ok) setSubmitted(true);
        else setError(result.error);
      } else {
        const result = await sendProposal(input(), direct);
        if (result.ok)
          router.push(
            (direct ? "/framlegg/" : "/bidra/sak/") + result.value.id,
          );
        else setError(result.error);
      }
    } catch {
      setError(
        recordFeedback
          ? "Meldinga kunne ikkje sendast. Prøv igjen."
          : "Framlegget kunne ikkje sendast. Prøv igjen.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (recordFeedback && submitted)
    return (
      <section className="notice" role="status">
        <h2>Takk for meldinga</h2>
        <p>Redaksjonen går gjennom tilbakemeldinga di.</p>
        <p>
          Meldinga gjeld {feedbackIssueNames[issue].toLowerCase()} for BIN{" "}
          {recordFeedback.bin} · TSB {recordFeedback.tsb}.
        </p>
      </section>
    );
  return (
    <form onSubmit={submit} className="editor-form">
      <ol className="steps" aria-label="Steg">
        <li aria-current={step === 1 ? "step" : undefined}>1. Opplysningar</li>
        <li aria-current={step === 2 ? "step" : undefined}>
          2. Sjå over og send
        </li>
      </ol>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div hidden={step !== 1}>
        {recordFeedback ? (
          <>
            <fieldset>
              <legend>Kva gjeld bidraget?</legend>
              <p>
                {recordFeedback.title}
                {recordFeedback.bin && <> · BIN {recordFeedback.bin}</>} · TSB{" "}
                {recordFeedback.tsb}
              </p>
              {(
                Object.entries(feedbackIssueNames) as [
                  RecordFeedbackIssue,
                  string,
                ][]
              ).map(([value, label]) => (
                <label className="check" key={value}>
                  <input
                    type="radio"
                    name="issue"
                    value={value}
                    checked={issue === value}
                    onChange={() => setIssue(value)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Forklaring og kjelder</legend>
              <label>
                Forklaring
                <span className="hint">
                  Skriv kva du vil bidra med, kva som bør rettast, eller kva du
                  vil gi tilbakemelding om.
                </span>
                <textarea
                  required={step === 1}
                  minLength={step === 1 ? 10 : undefined}
                  maxLength={10000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={5}
                />
              </label>
              <label>
                Dokumentasjon og kjelder
                <span className="hint">
                  Valfritt. Til dømes ei kataloglenkje, boktittel eller sidetal.
                </span>
                <textarea
                  maxLength={10000}
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  rows={3}
                />
              </label>
            </fieldset>
            <fieldset>
              <legend>Kontakt (valfritt)</legend>
              <p>
                E-postadressa blir ikkje vist offentleg. Redaksjonen kan
                kontakte deg dersom noko er uklart.
              </p>
              <label>
                Namn
                <input
                  autoComplete="name"
                  maxLength={150}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                E-post
                <input
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </fieldset>
          </>
        ) : (
          <>
            <fieldset>
              <legend>
                {direct ? "Kva vil du endre?" : "Kva vil du bidra med?"}
              </legend>
              {entity ? (
                <label>
                  Type endring
                  <select
                    value={action}
                    onChange={(e) => {
                      setAction(e.target.value);
                      setTarget(null);
                    }}
                  >
                    <option value="edit">Rett opplysningar</option>
                    <option value="merge">
                      Slå saman med ei anna oppføring
                    </option>
                    <option value="split">Del opp ei oppføring</option>
                  </select>
                </label>
              ) : (
                <p>Ny oppføring i {kindNames[kind].toLowerCase()}.</p>
              )}
              {action === "merge" ? (
                <>
                  <p>
                    Oppskriftene til <strong>{entity?.label}</strong> blir
                    knytte til oppføringa du vel nedanfor. Dei gamle
                    namneformene blir tekne vare på.
                  </p>
                  <label>
                    Søk etter oppføringa som skal behaldast
                    <input
                      type="search"
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <div className="search-results">
                    {results
                      .filter((e) => e.id !== entity?.id)
                      .map((e) => (
                        <button
                          type="button"
                          key={e.id}
                          aria-pressed={target?.id === e.id}
                          onClick={() => setTarget(e)}
                        >
                          {e.label} <small>{e.count} oppskrifter</small>
                        </button>
                      ))}
                  </div>
                  {target && (
                    <p className="notice">
                      Behald: <strong>{target.label}</strong>
                    </p>
                  )}
                </>
              ) : (
                <>
                  <label htmlFor={labelId}>
                    {action === "split"
                      ? "Namn på den nye oppføringa"
                      : "Namn / føretrekt skrivemåte"}
                    <input
                      id={labelId}
                      aria-describedby={labelId + "-help"}
                      required={step === 1}
                      maxLength={300}
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                    />
                  </label>
                  <p className="hint" id={labelId + "-help"}>
                    {kind === "place"
                      ? "Namnet som skal visast i registeret, til dømes «Austad». Kommune og distrikt har eigne felt nedanfor."
                      : kind === "person"
                        ? "Det fulle namnet personen skal førast under. Forkortingar og andre namneformer skriv du i neste felt."
                        : "Namnet eller tittelen kjelda skal visast med i registeret. Arkiv, samling og utgåve har eigne felt nedanfor."}
                  </p>
                  <label>
                    Andre namn og skrivemåtar
                    <span className="hint">
                      Valfritt. Andre skrivemåtar, forkortingar eller eldre
                      namn. Skriv éin variant per linje.
                    </span>
                    <textarea
                      value={aliases}
                      onChange={(e) => setAliases(e.target.value)}
                      rows={3}
                    />
                  </label>
                  <DetailFields
                    kind={kind}
                    value={details}
                    onChange={setDetails}
                  />
                </>
              )}
              {action === "split" && (
                <fieldset>
                  <legend>Oppskrifter som skal flyttast</legend>
                  <p>
                    Vel berre oppskriftene som høyrer til den nye oppføringa.
                  </p>
                  {links.map((l) => {
                    const key = l.record_id + "|" + l.role;
                    return (
                      <label className="check" key={key}>
                        <input
                          type="checkbox"
                          checked={selected.includes(key)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected, key]
                                : selected.filter((v) => v !== key),
                            )
                          }
                        />
                        <span>
                          {l.title}
                          <small>
                            {roleNames[l.role]} · Originaltekst: {l.raw}
                          </small>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              )}
            </fieldset>
            <fieldset>
              <legend>Kvifor er dette rett?</legend>
              <label>
                Grunngjeving{" "}
                <span className="hint">
                  Kva bør rettast, og kvifor? Minst ti teikn.
                </span>
                <textarea
                  required={step === 1}
                  minLength={10}
                  maxLength={10000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={4}
                />
              </label>
              <label>
                Dokumentasjon og kjelder{" "}
                <span className="hint">
                  Valfritt. Kjeldene som underbyggjer endringa, til dømes ei
                  kataloglenkje, boktittel og sidetal. Forklar gjerne kva kjelda
                  viser.
                </span>
                <textarea
                  maxLength={10000}
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  rows={3}
                />
              </label>
            </fieldset>
            {!direct && (
              <fieldset>
                <legend>Namn, kontakt og kreditering</legend>
                <p>
                  Desse felta er valfrie. Du kan bidra utan å oppgi namn eller
                  e-post.
                </p>
                <label>
                  Namn
                  <input
                    required={credit && step === 1}
                    autoComplete="name"
                    maxLength={150}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  E-post
                  <span className="hint">
                    Kan redaktøren kontakte deg? E-postadressa blir ikkje vist
                    offentleg.
                  </span>
                  <input
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={credit}
                    onChange={(e) => setCredit(e.target.checked)}
                  />
                  <span>
                    Eg ønskjer å bli kreditert med namn som kjelde for endringa.
                  </span>
                </label>
                <p className="hint">
                  Kontaktopplysningane blir lagra saman med saka og er berre
                  tilgjengelege for redaksjonen. Namnet blir berre teke med i
                  offentleg eksport dersom du kryssar av ovanfor.
                </p>
              </fieldset>
            )}
          </>
        )}
        <button className="primary" type="submit">
          {recordFeedback ? "Sjå over meldinga →" : "Sjå over framlegget →"}
        </button>
      </div>
      {step === 2 && (
        <section>
          <h2>
            Sjå over{" "}
            {recordFeedback ? "meldinga" : direct ? "endringa" : "framlegget"}
          </h2>
          {recordFeedback ? (
            <dl>
              <dt>Oppskrift</dt>
              <dd>
                {recordFeedback.title} · BIN {recordFeedback.bin} · TSB{" "}
                {recordFeedback.tsb}
              </dd>
              <dt>Bidraget gjeld</dt>
              <dd>{feedbackIssueNames[issue]}</dd>
              <dt>Forklaring</dt>
              <dd className="preserve">{reason}</dd>
              <dt>Dokumentasjon</dt>
              <dd className="preserve">{evidence || "Ikkje oppgitt"}</dd>
              <dt>Kontakt</dt>
              <dd>
                {name || "Utan namn"} {email && "· " + email}
              </dd>
            </dl>
          ) : (
            <dl>
              <dt>Oppføring</dt>
              <dd>{entity?.label || label}</dd>
              <dt>Endring</dt>
              <dd>
                {action === "merge"
                  ? "Slå saman med " + target?.label
                  : action === "split"
                    ? "Del ut " +
                      label +
                      " (" +
                      selected.length +
                      " oppskrifter)"
                    : label}
              </dd>
              <dt>Andre namn</dt>
              <dd className="preserve">{aliases || "Ingen"}</dd>
              {Object.entries(details).map(([key, value]) => (
                <div key={key}>
                  <dt>
                    {detailsFields[kind].find(([k]) => k === key)?.[1] || key}
                  </dt>
                  <dd>{value || "Ikkje oppgitt"}</dd>
                </div>
              ))}
              <dt>Grunngjeving</dt>
              <dd className="preserve">{reason}</dd>
              <dt>Dokumentasjon</dt>
              <dd className="preserve">{evidence || "Ikkje oppgitt"}</dd>
              {!direct && (
                <>
                  <dt>Kontakt</dt>
                  <dd>
                    {name || "Utan namn"} {email && "· " + email}
                  </dd>
                  <dt>Offentleg kreditering</dt>
                  <dd>{credit ? "Ja, med namnet " + name : "Nei"}</dd>
                </>
              )}
            </dl>
          )}
          <p>
            {recordFeedback
              ? "Redaksjonen vurderer meldinga. Ingen opplysningar i arkivet blir endra automatisk."
              : direct
                ? "Endringa blir lagra som ei godkjend redaksjonsavgjerd. Deretter kan ein med publiseringsrett velje «Publiser til Balladearkivet»."
                : "Redaksjonen vurderer framlegget før noko blir endra."}
          </p>
          <div className="actions">
            <button type="button" onClick={() => setStep(1)} disabled={busy}>
              ← Endre opplysningar
            </button>
            <button className="primary" disabled={busy}>
              {busy
                ? "Lagrar …"
                : recordFeedback
                  ? "Send tilbakemelding"
                  : direct
                    ? "Lagre redaksjonsavgjerd"
                    : "Send framlegg"}
            </button>
          </div>
        </section>
      )}
    </form>
  );
}
