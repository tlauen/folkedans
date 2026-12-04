import Link from "next/link";
import { requireEditor } from "@/lib/auth";
import { melodyTracks } from "@/lib/melodies";
import { PageTitle } from "@/app/components";
export default async function Melodies() {
  await requireEditor("folkedans");
  const tracks = await melodyTracks(true);
  return (
    <>
      <PageTitle title="Melodiar">
        <p>Prøvelytt, vurder tilbakemeldingar og last opp retta MusicXML.</p>
      </PageTitle>
      <p>
        <a className="button" href="/melodiar/ny">
          Legg til melodi
        </a>
      </p>
      <div className="case-list">
        {tracks.map((t) => (
          <Link className="case-row" key={t.id} href={"/melodiar/" + t.id}>
            <span>
              <strong>
                {t.title}
                {t.variant ? " · " + t.variant : ""}
              </strong>
              <small>
                {t.tempo} slag/min
                {t.superseded_by ? " · Tidlegare melodidel – historikk" : ""}
                {!t.active_revision ? " · Utkast – ventar på godkjenning" : ""}
              </small>
            </span>
            <span>Opne →</span>
          </Link>
        ))}
      </div>
    </>
  );
}
