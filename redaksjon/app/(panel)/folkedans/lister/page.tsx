import { requireEditor } from "@/lib/auth";
import { mayPublishMelodies } from "@/lib/domain";
import { danceRows, danceSources, dancePublicationStatus } from "@/lib/dances";
import {
  categoryNames,
  categoryInput,
  danceCategories,
} from "@/lib/dance-input";
import { importGoogleAction, toggleGoogleAction } from "@/app/dance-actions";
import { PageTitle, Messages } from "@/app/components";
export default async function Lists({
  searchParams,
}: {
  searchParams: Promise<{
    kategori?: string;
    q?: string;
    feil?: string;
    lagra?: string;
    henta?: string;
  }>;
}) {
  const user = await requireEditor("folkedans"),
    q = await searchParams;
  const category = categoryInput.safeParse(q.kategori);
  const selected = category.success ? category.data : "songdans";
  const [all, sources, publish] = await Promise.all([
    danceRows(selected),
    danceSources(),
    dancePublicationStatus(),
  ]);
  const found = all.filter(
    (r) =>
      !q.q ||
      Object.values(r.data).some((v) =>
        v.toLocaleLowerCase("nn").includes(q.q!.toLocaleLowerCase("nn")),
      ),
  );
  return (
    <>
      <PageTitle title="Lister for folkedans.net">
        <p>
          Rett opplysningar, legg til rader og knyt melodiar til dansane.
          Godkjende endringar blir publiserte automatisk.
        </p>
      </PageTitle>
      <p role="status">
        {publish.pending
          ? "Godkjende endringar ventar på automatisk publisering (vanlegvis innan 15 minutt)."
          : "Alle godkjende listeendringar er publiserte."}{" "}
        {publish.live_at &&
          "Sist publisert " +
            new Date(publish.live_at).toLocaleString("nn-NO", {
              timeZone: "Europe/Oslo",
            })}
      </p>
      <Messages error={q.feil} saved={q.lagra} />
      {q.henta && (
        <p role="status">Google er lesen. Nye bidrag ligg under Framlegg.</p>
      )}
      <p>
        <a
          className="button"
          href={"/folkedans/lister/ny?kategori=" + selected}
        >
          Legg til rad
        </a>
      </p>
      <nav aria-label="Dansetypar" className="melody-versions">
        {danceCategories.map((key) => (
          <a
            key={key}
            href={"?kategori=" + key}
            aria-current={selected === key ? "page" : undefined}
          >
            {categoryNames[key]}
          </a>
        ))}
      </nav>
      <h2>{categoryNames[selected]}</h2>
      <form className="editor-form" method="get">
        <input type="hidden" name="kategori" value={selected} />
        <label>
          Søk
          <input name="q" defaultValue={q.q} maxLength={250} />
        </label>
        <button>Søk</button>
      </form>
      <p>{found.length} oppføringar.</p>
      <div className="case-list">
        {found.map((r) => (
          <a className="case-row" key={r.id} href={"/folkedans/lister/" + r.id}>
            <span>
              <strong>{r.data.Namn}</strong>
              <small>
                {categoryNames[r.category]} · {r.data.Kjelde} · side{" "}
                {r.data.Sidetal}
              </small>
            </span>
            <span>Opne →</span>
          </a>
        ))}
      </div>
      <section className="card">
        <h2>Google i overgangsperioden</h2>
        <p>
          Bidrag blir lesne inn som framlegg. Endringar i panelet blir ikkje
          skrivne tilbake til Google. Innlesinga kan slåast av når
          bidragsytarane er klare.
        </p>
        {sources
          .filter((s) => s.category === selected)
          .map((s) => (
            <div key={s.category}>
              <h3>{categoryNames[s.category]}</h3>
              <p>
                {s.enabled ? "Innlesing er på." : "Innlesing er av."}{" "}
                {s.last_sync
                  ? "Sist henta " +
                    new Date(s.last_sync).toLocaleString("nn-NO", {
                      timeZone: "Europe/Oslo",
                    })
                  : "Ikkje henta etter grunnimporten."}
              </p>
              {s.error && <p role="alert">{s.error}</p>}
              {mayPublishMelodies(user) && s.enabled && (
                <form action={importGoogleAction}>
                  <input type="hidden" name="category" value={s.category} />
                  <button>Hent frå Google: {categoryNames[s.category]}</button>
                </form>
              )}
              {mayPublishMelodies(user) && (
                <form action={toggleGoogleAction}>
                  <input type="hidden" name="category" value={s.category} />
                  <input
                    type="hidden"
                    name="enabled"
                    value={s.enabled ? "0" : "1"}
                  />
                  <button>
                    {s.enabled ? "Slå av innlesing" : "Slå på innlesing"}
                  </button>
                </form>
              )}
            </div>
          ))}
      </section>
    </>
  );
}
