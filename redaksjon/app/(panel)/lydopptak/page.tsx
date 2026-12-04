import { requireEditor } from "@/lib/auth";
import { audioRecordings, audioSettings } from "@/lib/audio";
import { mayPublish } from "@/lib/domain";
import { PageTitle, Messages } from "@/app/components";
import { toggleAudio } from "@/app/actions";
import RecordingForm from "./recording-form";
export const dynamic = "force-dynamic";
export default async function Audio({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; feil?: string; lagra?: string }>;
}) {
  const user = await requireEditor("balladearkivet"),
    p = await searchParams,
    settings = await audioSettings(),
    all = await audioRecordings();
  const query = (p.q || "").trim().toLocaleLowerCase("nn");
  const items = all.filter((r) =>
    [r.title, r.singer, r.place, r.tsb]
      .join(" ")
      .toLocaleLowerCase("nn")
      .includes(query),
  );
  const edit = mayPublish(user, "source");
  return (
    <>
      <PageTitle title="Lydopptak">
        <p>
          Opptak frå Folkemusikkarkivet i Telemark og Norsk folkemusikksamling /
          Nasjonalbiblioteket. Tekstarkivet er eit sjølvstendig grunnlag.
        </p>
      </PageTitle>
      <Messages error={p.feil} saved={p.lagra} />
      <section
        className="card audio-switch"
        aria-labelledby="audio-switch-title"
      >
        <h2 id="audio-switch-title">
          Offentleg lydtillegg: {settings.enabled ? "På" : "Av"}
        </h2>
        <p>
          Av-brytaren skjuler spelarar, lydkoplingar, lydregister og balladar
          med berre lyd. Endringa slår gjennom på opne sider innan om lag 30
          sekund, og ved neste sidelasting. Tekstoppskriftene blir ikkje endra.
          Filene blir bevarte i GitHub.
        </p>
        {user.role === "admin" && (
          <form action={toggleAudio}>
            <input type="hidden" name="version" value={settings.version} />
            <input
              type="hidden"
              name="enabled"
              value={String(!settings.enabled)}
            />
            <button className={settings.enabled ? "" : "primary"}>
              {settings.enabled ? "Slå av lydtillegget" : "Slå på lydtillegget"}
            </button>
          </form>
        )}
      </section>
      <p className="notice">
        Koplingane er først henta frå TSB-nummera i kjelda. Det betyr same
        balladetype, ikkje same tekstvariant. «Vurdert» blir berre sett når ein
        redaktør lagrar ei avgjerd her. Ei kopling til ei bestemt oppskrift krev
        grunngjeving.
      </p>
      <form className="search-form">
        <label htmlFor="audio-search">
          Finn opptak etter tittel, songar, stad eller TSB
        </label>
        <div className="actions">
          <input id="audio-search" name="q" type="search" defaultValue={p.q} />
          <button>Søk</button>
        </div>
      </form>
      <p>
        {items.length} av {all.length} opptak ·{" "}
        {all.filter((r) => r.reviewed).length} redaksjonelt vurderte.
      </p>
      <div className="audio-editor-list">
        {items.map((r) => (
          <details className="card" key={r.id}>
            <summary>
              <strong>{r.title}</strong> · {r.singer} · {r.tsb}
              <span className="audio-status">
                {!r.active
                  ? "Skjult"
                  : r.reviewed
                    ? "Vurdert"
                    : "TSB frå kjelda"}
              </span>
            </summary>
            <p>
              {r.place && <>{r.place} · </>}Kjelde/kopling: TSB {r.source_tsb}
            </p>
            <audio
              controls
              preload="none"
              src={r.file_url}
              aria-label={r.title + " med " + r.singer}
            />
            <p>
              Kjelde: {r.source_name}
              {r.source_url && (
                <>
                  {" "}
                  · <a href={r.source_url}>Originalopptaket</a>
                </>
              )}
              {r.source_page && (
                <>
                  {" "}
                  · <a href={r.source_page}>Kjeldeopplysningar</a>
                </>
              )}
            </p>
            <RecordingForm record={r} canEdit={edit} />
          </details>
        ))}
      </div>
    </>
  );
}
