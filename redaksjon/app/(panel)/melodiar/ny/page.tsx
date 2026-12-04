import { requireEditor } from "@/lib/auth";
import { danceRows } from "@/lib/dances";
import { melodyTracks } from "@/lib/melodies";
import { PageTitle, Messages } from "@/app/components";
import { createMelodyAction } from "@/app/melody-actions";
export default async function New({
  searchParams,
}: {
  searchParams: Promise<{ rad?: string; feil?: string }>;
}) {
  await requireEditor("folkedans");
  const q = await searchParams,
    [all, tracks] = await Promise.all([danceRows(), melodyTracks()]);
  const groups = [...new Map(tracks.map((t) => [t.group_id, t])).values()];
  return (
    <>
      <PageTitle title="Legg til melodi">
        <p>
          Last opp ei notefil, knyt henne til ei listerad og prøvelytt før
          godkjenning. Utkast blir ikkje offentlege.
        </p>
      </PageTitle>
      <Messages error={q.feil} />
      <section className="card narrow">
        <form action={createMelodyAction} className="editor-form">
          <label>
            Song eller dans i lista
            <select name="row_id" required defaultValue={q.rad || ""}>
              <option value="">Vel ei rad</option>
              {all.map((r) => (
                <option value={r.id} key={r.id}>
                  {r.data.Namn} · {r.data.Kjelde} · side {r.data.Sidetal}
                </option>
              ))}
            </select>
          </label>
          <p>
            Manglar rada?{" "}
            <a href="/folkedans/lister/ny">Send inn ei ny rad først.</a>
          </p>
          <label>
            Song- eller slåttenamn
            <input name="title" required maxLength={250} />
          </label>
          <label>
            Variant eller del
            <input
              name="variant"
              maxLength={150}
              placeholder="Til dømes valsedel"
            />
          </label>
          <label>
            Melodigruppe
            <select name="group_id" defaultValue="">
              <option value="">Ny melodi</option>
              {groups.map((t) => (
                <option key={t.group_id} value={t.group_id}>
                  {t.title} – ny variant eller del
                </option>
              ))}
            </select>
          </label>
          <label>
            Bok, utgåve og notesidetal
            <input name="source_label" required maxLength={500} />
          </label>
          <label>
            Lenkje til kjelda
            <input name="source_url" type="url" />
          </label>
          <label>
            Bidragsytar
            <input name="contributor" required maxLength={150} />
          </label>
          <label>
            Tempo (slag/min)
            <input
              name="tempo"
              type="number"
              min={40}
              max={160}
              required
              defaultValue={100}
            />
          </label>
          <label>
            Slageining
            <select name="beat_unit" defaultValue="1">
              <option value="0.5">Åttandedel</option>
              <option value="1">Firedel</option>
              <option value="1.5">Punktert firedel</option>
              <option value="2">Halvnote</option>
              <option value="3">Punktert halvnote</option>
            </select>
          </label>
          <label>
            Standardinstrument
            <select name="instrument" defaultValue="piano">
              <option value="piano">Piano</option>
              <option value="violin">Fele</option>
            </select>
          </label>
          <fieldset>
            <legend>Opphav til notefila</legend>
            <label>
              Avskriftstype
              <select name="generation_type" defaultValue="human">
                <option value="human">Menneskeleg avskrift</option>
                <option value="ai">KI-generert avskrift</option>
              </select>
            </label>
            <label>
              Genereringsdato (berre KI)
              <input name="generation_date" type="date" />
            </label>
            <label>
              KI-agent og eventuell modell (berre KI)
              <input name="generation_agent" maxLength={150} />
            </label>
          </fieldset>
          <label>
            MusicXML-fil
            <input name="file" type="file" accept=".xml,.musicxml" required />
          </label>
          <label>
            Kjeldekontroll, bruksløyve og merknad
            <textarea name="reason" required maxLength={2000} />
          </label>
          <button>Last opp og prøvelytt</button>
        </form>
      </section>
    </>
  );
}
