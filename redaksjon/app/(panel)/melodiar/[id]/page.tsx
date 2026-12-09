import Link from "next/link";
import pilot from "@/data/turdans-pilot.json";
import { notFound } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { mayPublishMelodies } from "@/lib/domain";
import {
  melodyTracks,
  melodyVersions,
  melodyFeedback,
  scansionFeedback,
  baseTracks,
} from "@/lib/melodies";
import { PageTitle, Messages } from "@/app/components";
import {
  approveMusicXml,
  saveInstrumentAction,
  uploadMusicXml,
  saveMelodyTempo,
  decideMelodyFeedback,
} from "@/app/melody-actions";
import MelodyPreview from "../melody-preview";
export default async function MelodyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params,
    q = await searchParams,
    user = await requireEditor("folkedans");
  const track = (await melodyTracks(true)).find((t) => t.id === id);
  if (!track) notFound();
  const [versions, feedback, scansion] = await Promise.all([
    melodyVersions(id),
    melodyFeedback(id),
    scansionFeedback(track.group_id),
  ]);
  const selected = versions.find(
    (v) => v.id === (q.preview || track.active_revision || versions[0]?.id),
  );
  if (!selected) notFound();
  const canEdit = mayPublishMelodies(user),
    base = baseTracks.find((t) => t.id === id);
  const current = feedback.filter((f) => f.revision === selected.id),
    right = current.filter((f) => f.rating === "right").length,
    wrong = current.filter((f) => f.rating === "wrong").length;
  const tempos = current
    .filter((f) => f.tempo !== null)
    .map((f) => f.tempo!)
    .sort((a, b) => a - b);
  const median = tempos.length ? tempos[Math.floor(tempos.length / 2)] : null;
  return (
    <>
      <PageTitle
        title={track.title + (track.variant ? " · " + track.variant : "")}
      >
        <p>
          <Link href="/melodiar">← Alle melodiar</Link> ·{" "}
          <a
            href={
              "https://folkedans.net/melodi/" +
              track.group_id +
              "/?melodi=" +
              id
            }
          >
            Offentleg avspelingsside
          </a>
        </p>
      </PageTitle>
      {track.superseded_by && <p>Denne tidlegare melodidelen er erstatta av <Link href={"/melodiar/" + track.superseded_by}>den samla melodien</Link>. Historikk og tilbakemeldingar er bevarte her.</p>}
      <Messages error={q.feil} saved={q.lagra} />
      {canEdit && (
        <section className="card narrow">
          <h2>Standardinstrument</h2>
          <form action={saveInstrumentAction} className="editor-form">
            <input type="hidden" name="id" value={id} />
            <label>
              Instrument
              <select
                name="instrument"
                defaultValue={track.instrument || "piano"}
              >
                <option value="piano">Piano</option>
                <option value="violin">Fele</option>
              </select>
            </label>
            <button>Lagre instrument</button>
          </form>
        </section>
      )}
      <section className="card">
        <h2>Prøvelytt og sjå notane</h2>
        <p>
          {selected.id === track.active_revision
            ? "Dette er den gjeldande melodiversjonen."
            : selected.status === "draft"
              ? "Dette er ei opplasting som ventar på godkjenning."
              : "Dette er ein tidlegare godkjend versjon."}
        </p>
        <nav aria-label="Melodiversjonar" className="melody-versions">
          {versions.map((v, index) => (
            <Link
              key={v.id}
              aria-current={v.id === selected.id ? "page" : undefined}
              href={"?preview=" + v.id}
            >
              {v.id === track.active_revision
                ? "Gjeldande"
                : v.status === "draft"
                  ? "Opplasting"
                  : "Tidlegare versjon"}{" "}
              ·{" "}
              {new Date(v.created_at).toLocaleDateString("nn-NO", {
                timeZone: "Europe/Oslo",
              })}{" "}
              · {index + 1}
            </Link>
          ))}
        </nav>
        <p>{selected.reason}</p>
        <MelodyPreview
          key={selected.id}
          xml={selected.xml}
          scoreImages={pilot.find(t => t.group_id === track.group_id)?.score_images || []}
          title={track.title}
          tempo={track.tempo}
          instrument={track.instrument}
          contributor={track.contributor}
          beatUnit={track.beat_unit}
          sourceUrl={track.source_url || base?.source_url || ""}
          generation={track.generation || base?.generation || undefined}
          optionalPickupDuration={base?.optional_pickup_duration || 0}
          bookSystemStarts={
            selected.content_hash === base?.content_hash
              ? base?.book_system_starts || []
              : []
          }
        />
        {canEdit && selected.id !== track.active_revision && (
          <form action={approveMusicXml} className="editor-form">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="version" value={track.version} />
            <input type="hidden" name="revision" value={selected.id} />
            <label className="check">
              <input type="checkbox" name="listened" required />
              Eg har prøvelytta og kontrollert denne versjonen.
            </label>
            <button className="primary">
              {selected.status === "draft"
                ? "Godkjenn og bruk denne versjonen"
                : "Gå tilbake til denne versjonen"}
            </button>
            <p className="hint">
              Lyd, notemarkør og nedlasting brukar den godkjende fila. Tidlegare
              versjonar blir bevarte.
            </p>
          </form>
        )}
      </section>
      <section className="card">
        <h2>Tilbakemeldingar om vald versjon</h2>
        <p>
          {right} meiner avspelinga verkar rett · {wrong} melder feil.
        </p>
        <p>
          {tempos.length
            ? `${tempos.length} tempoforslag: ${tempos.join(", ")} slag/min. Midterste forslag: ${median}.`
            : "Ingen tempoforslag enno."}
        </p>
        {canEdit && (
          <form action={saveMelodyTempo} className="editor-form">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="version" value={track.version} />
            <label>
              Standardtempo (slag/min)
              <input
                name="tempo"
                type="number"
                min="40"
                max="240"
                defaultValue={track.tempo}
                required
              />
            </label>
            <button>Lagre standardtempo</button>
          </form>
        )}
        {current.map((f) => (
          <article className="melody-feedback-item" key={f.id}>
            <p>
              <strong>
                {f.rating === "wrong"
                  ? "Meld feil"
                  : f.rating === "right"
                    ? "Verkar rett"
                    : "Tempoforslag"}
              </strong>{" "}
              · Ved {f.beat.toFixed(2)} firedelsslag
              {f.tempo !== null ? " · " + f.tempo + " slag/min" : ""}
            </p>
            <p className="preserve-lines">{f.comment}</p>
            {canEdit ? (
              <form action={decideMelodyFeedback} className="editor-form">
                <input type="hidden" name="track_id" value={id} />
                <input type="hidden" name="id" value={f.id} />
                <label>
                  Status
                  <select name="status" defaultValue={f.status}>
                    <option value="new">Ny</option>
                    <option value="resolved">Følgd opp</option>
                    <option value="rejected">Avvist</option>
                  </select>
                </label>
                <label>
                  Redaksjonsnotat
                  <textarea
                    name="decision"
                    maxLength={2000}
                    defaultValue={f.decision}
                  />
                </label>
                <button>Lagre vurdering</button>
              </form>
            ) : (
              <p>
                {f.status === "resolved"
                  ? "Følgd opp"
                  : f.status === "rejected"
                    ? "Avvist"
                    : "Ny"}
              </p>
            )}
          </article>
        ))}
        {feedback.length === 200 && (
          <p>Viser dei 200 nyaste tilbakemeldingane.</p>
        )}
      </section>
      {scansion.length > 0 && (
        <section className="card">
          <h2>Tilbakemeldingar om skanderinga</h2>
          <p>Gjeld heile songen, med eige versnummer og skanderingsversjon.</p>
          {scansion.map((f) => (
            <article className="melody-feedback-item" key={f.id}>
              <p>
                <strong>Vers {f.scansion.verse}</strong> ·{" "}
                {f.rating === "right"
                  ? "Verkar rett"
                  : f.rating === "wrong"
                    ? "Meld feil"
                    : "Tempoforslag"}
                {f.tempo !== null ? ` · ${f.tempo} slag/min` : ""}
              </p>
              <p>
                <a
                  href={`https://folkedans.net/melodi/${track.group_id}/heile-songen/#vers-${f.scansion.verse}`}
                >
                  Opne verset
                </a>{" "}
                · Ved {f.scansion.beat.toFixed(2)} firedelsslag i songen
              </p>
              <details>
                <summary>Versjonen meldinga gjeld</summary>
                <code>{f.scansion.revision}</code>
              </details>
              <p className="preserve-lines">{f.comment}</p>
              {canEdit ? (
                <form action={decideMelodyFeedback} className="editor-form">
                  <input type="hidden" name="track_id" value={id} />
                  <input type="hidden" name="id" value={f.id} />
                  <label>
                    Status
                    <select name="status" defaultValue={f.status}>
                      <option value="new">Ny</option>
                      <option value="resolved">Følgd opp</option>
                      <option value="rejected">Avvist</option>
                    </select>
                  </label>
                  <label>
                    Oppfølging
                    <textarea
                      name="decision"
                      maxLength={2000}
                      defaultValue={f.decision}
                    />
                  </label>
                  <button>Lagre vurdering</button>
                </form>
              ) : (
                <p>
                  {f.status === "resolved"
                    ? "Følgd opp"
                    : f.status === "rejected"
                      ? "Avvist"
                      : "Ny"}
                </p>
              )}
            </article>
          ))}
          {scansion.length === 200 && (
            <p>Viser dei 200 nyaste tilbakemeldingane.</p>
          )}
        </section>
      )}
      {canEdit && (
        <section className="card">
          <h2>Last opp retta MusicXML</h2>
          <p>
            Last opp éi melodistemme med songteksten under notane. Opplastinga
            erstattar ikkje gjeldande versjon før du har prøvelytta og godkjent.
          </p>
          <form action={uploadMusicXml} className="editor-form">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="version" value={track.version} />
            <label>
              MusicXML-fil
              <input type="file" name="file" accept=".musicxml,.xml" required />
            </label>
            <label>
              Kva er retta?
              <textarea name="reason" minLength={3} maxLength={2000} required />
            </label>
            <button className="primary">Last opp til prøvelytting</button>
          </form>
        </section>
      )}
    </>
  );
}
