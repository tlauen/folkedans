"use client";
import { useState } from "react";
import { updateRecording } from "@/app/actions";
import type { Recording } from "@/lib/audio";
import ballads from "@/data/lydballadar.json";
export default function RecordingForm({
  record: r,
  canEdit,
}: {
  record: Recording;
  canEdit: boolean;
}) {
  const [tsb, setTsb] = useState(r.tsb),
    [ballad, setBallad] = useState(r.ballad_url);
  return (
    <form action={updateRecording} className="editor-form">
      <fieldset disabled={!canEdit}>
        <legend>Vurder koplinga</legend>
        <input type="hidden" name="id" value={r.id} />
        <input type="hidden" name="version" value={r.version} />
        <label>
          TSB-nummer
          <input
            name="tsb"
            value={tsb}
            onChange={(e) => {
              setTsb(e.target.value.toUpperCase());
              setBallad("");
            }}
            pattern="[A-F][0-9]{3}[A-Z]?"
            required
            aria-describedby={r.id + "-tsb-help"}
          />
        </label>
        <p className="hint" id={r.id + "-tsb-help"}>
          Bokstav og tre siffer, til dømes A039. Endre berre med fagleg
          grunnlag.
        </p>
        <label>
          Balladeside
          <select
            name="ballad_url"
            value={ballad}
            onChange={(e) => setBallad(e.target.value)}
            aria-describedby={r.id + "-ballad-help"}
          >
            <option value="">
              Alle titlar med dette TSB-nummeret (same balladetype)
            </option>
            {ballads
              .filter((b) => b.tsb === tsb)
              .map((b) => (
                <option key={b.url} value={b.url}>
                  {b.title}
                </option>
              ))}
          </select>
        </label>
        <p className="hint" id={r.id + "-ballad-help"}>
          Vel ei bestemt side om opptaket berre skal visast under denne
          tittelen.
        </p>
        <label>
          Eventuell bestemt tekstoppskrift
          <input
            name="record_url"
            defaultValue={r.record_url}
            placeholder="https://folkedans.net/ballade/…/oppskrift1/"
            aria-describedby={r.id + "-record-help"}
          />
        </label>
        <p className="hint" id={r.id + "-record-help"}>
          La feltet stå tomt dersom opptaket berre er av same balladetype. Ei
          bestemt oppskrift krev dokumentasjon nedanfor.
        </p>
        <label>
          Fagleg grunngjeving og dokumentasjon
          <textarea
            name="note"
            defaultValue={r.note}
            maxLength={3000}
            aria-describedby={r.id + "-note-help"}
          />
        </label>
        <p className="hint" id={r.id + "-note-help"}>
          Blir vist saman med opptaket. Ikkje skriv private kontaktopplysningar.
        </p>
        <label className="check">
          <input type="checkbox" name="active" defaultChecked={r.active} />
          Vis opptaket når lydtillegget er på
        </label>
        {canEdit && <button className="primary">Lagre vurdering</button>}
      </fieldset>
    </form>
  );
}
