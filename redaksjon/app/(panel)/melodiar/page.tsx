import Link from "next/link";
import { melodyTracks } from "@/lib/melodies";
import { PageTitle } from "@/app/components";
export default async function Melodies() {
  const tracks = await melodyTracks();
  return (
    <>
      <PageTitle title="Melodiar">
        <p>Prøvelytt, vurder tilbakemeldingar og last opp retta MusicXML.</p>
      </PageTitle>
      <div className="case-list">
        {tracks.map((t) => (
          <Link className="case-row" key={t.id} href={"/melodiar/" + t.id}>
            <span>
              <strong>
                {t.title}
                {t.variant ? " · " + t.variant : ""}
              </strong>
              <small>{t.tempo} slag/min</small>
            </span>
            <span>Opne →</span>
          </Link>
        ))}
      </div>
    </>
  );
}
