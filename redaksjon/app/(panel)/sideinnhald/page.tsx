import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { mayAccessSite, type EditorialSite } from "@/lib/domain";
import {
  contentCatalog,
  contentPage,
  pageEdits,
  siteFeedback,
  cleanContent,
} from "@/lib/site-content";
import { rows } from "@/lib/db";
import { decideSiteFeedbackAction } from "@/app/content-actions";
import ContentEditor from "./content-editor";
import ScansionEditor from "./scansion-editor";
import LyricsEditor from "./lyrics-editor";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    site?: string;
    side?: string;
    q?: string;
    felt?: string;
    feil?: string;
    lagra?: string;
  }>;
}) {
  const p = await searchParams,
    user = await requireEditor();
  const site: EditorialSite =
    p.site === "balladearkivet" ? "balladearkivet" : "folkedans";
  if (!mayAccessSite(user, site)) notFound();
  const page = p.side ? contentPage(p.side) : null;
  if (p.side && (!page || page.site !== site)) notFound();
  const canPublish =
    user.role === "admin" ||
    (site === "folkedans"
      ? user.can_publish_folkedans
      : user.can_publish &&
        ["person", "source", "place"].every((kind) =>
          user.domains.includes(kind as "person" | "source" | "place"),
        ));
  const feedback = await siteFeedback(site, p.side),
    edits = page ? await pageEdits(p.side!) : [];
  const results = Object.entries(contentCatalog())
    .filter(
      ([path, page]) =>
        page.site === site &&
        (!p.q ||
          (path + " " + page.title)
            .toLocaleLowerCase()
            .includes(p.q.toLocaleLowerCase())),
    )
    .slice(0, 60);
  const history = page
    ? await rows<{
        content_id: string;
        event: string;
        reason: string;
        created_at: string;
        name: string;
        before_state: { draft_html?: string; html?: string };
      }>(
        "SELECT h.content_id,h.event,h.reason,h.created_at,e.name,h.before_state FROM content_history h JOIN editors e ON e.id=h.actor_id WHERE h.content_id=ANY($1::text[]) ORDER BY h.id DESC LIMIT 40",
        [page.blocks.map((b) => b.id)],
      )
    : [];
  return (
    <>
      <p className="eyebrow">
        {site === "folkedans" ? "folkedans.net" : "Balladearkivet"}
      </p>
      <h1>Sideinnhald og tilbakemeldingar</h1>
      <p>
        Rett titlar, songtekst, ordforklaringar, bakgrunn og kjeldetilvisingar.
        Melodi, notar og tempo blir redigerte under{" "}
        <Link href="/melodiar">Melodiar og skandering</Link>. Originalkjeldene
        blir bevarte.
      </p>
      {p.feil && (
        <p role="alert" className="notice">
          {p.feil}
        </p>
      )}
      {p.lagra && (
        <p role="status" className="notice">
          Lagra.
        </p>
      )}
      <form className="search-form">
        <input type="hidden" name="site" value={site} />
        <label>
          Finn ei side
          <input type="search" name="q" defaultValue={p.q} />
        </label>
        <button>Søk</button>
      </form>
      {!page && (
        <section className="card">
          <h2>Sider</h2>
          <ul>
            {results.map(([path, item]) => (
              <li key={path}>
                <Link
                  href={
                    "/sideinnhald?" + new URLSearchParams({ site, side: path })
                  }
                >
                  {item.title}
                </Link>
                <small> {path}</small>
              </li>
            ))}
          </ul>
          {results.length === 60 && (
            <p>Viser dei første 60 treffa. Avgrens søket for å finne fleire.</p>
          )}
        </section>
      )}
      {page && (
        <section className="card">
          <h2>{page.title}</h2>
          <a href={"https://folkedans.net" + p.side}>
            Opne den offentlege sida ↗
          </a>
          <p>
            «Lagre utkast» endrar ikkje nettsida. «Publiser teksten» legg den
            godkjende teksten over nettstadens kjeldetekst. Alle versjonar blir
            bevarte.
          </p>
          {page.blocks.map((block) => {
            const edit = edits.find((e) => e.id === block.id);
            return (
              <details key={block.id} id={block.id} open={p.felt === block.id}>
                <summary>
                  {block.label}
                  {edit ? " · endra" : ""}
                </summary>
                {block.format === "lyrics" ? (
                  <LyricsEditor
                    id={block.id}
                    path={p.side!}
                    site={site}
                    html={edit?.draft_html ?? block.html}
                    version={edit?.version || 0}
                    canPublish={canPublish}
                  />
                ) : block.format === "scansion" ? (
                  <ScansionEditor
                    id={block.id}
                    path={p.side!}
                    site={site}
                    html={edit?.draft_html ?? block.html}
                    version={edit?.version || 0}
                    canPublish={canPublish}
                  />
                ) : (
                  <ContentEditor
                    id={block.id}
                    path={p.side!}
                    site={site}
                    html={edit?.draft_html ?? cleanContent(block.html)}
                    version={edit?.version || 0}
                    canPublish={canPublish}
                  />
                )}
                <details>
                  <summary>Opphavleg tekst</summary>
                  {block.format === "lyrics" ? (
                    <pre>{block.html}</pre>
                  ) : block.format === "scansion" ? (
                    <p>
                      Den opphavlege skanderinga og kjeldeutsnitta er bevarte i
                      grunnlaget.
                    </p>
                  ) : (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: cleanContent(block.html),
                      }}
                    />
                  )}
                </details>
              </details>
            );
          })}
          {history.length > 0 && (
            <details>
              <summary>Endringshistorikk og tidlegare tekst</summary>
              {history.map((h, i) => (
                <article key={i}>
                  <strong>
                    {h.event} · {h.name}
                  </strong>
                  <p>{h.reason}</p>
                  <small>{String(h.created_at)}</small>
                  <div
                    dangerouslySetInnerHTML={{
                      __html: cleanContent(
                        h.before_state.draft_html ?? h.before_state.html ?? "",
                      ),
                    }}
                  />
                </article>
              ))}
              <p>
                For å gå tilbake: kopier den tidlegare teksten til feltet og
                publiser med ei grunngjeving.
              </p>
            </details>
          )}
        </section>
      )}
      <section className="card">
        <h2>Tilbakemeldingar{page ? " til denne sida" : ""}</h2>
        {!feedback.length && <p>Ingen tilbakemeldingar enno.</p>}
        {feedback.map((f) => (
          <article className="melody-feedback-item" key={f.id}>
            <h3>{f.target_label}</h3>
            <p>
              <Link
                href={
                  "/sideinnhald?" +
                  new URLSearchParams({
                    site,
                    side: f.page_path,
                    ...(f.target_id ? { felt: f.target_id } : {}),
                  })
                }
              >
                Opne sida og rediger innhaldet
              </Link>
              {f.context.track_id && (
                <>
                  {" "}
                  ·{" "}
                  <Link
                    href={"/melodiar/" + encodeURIComponent(f.context.track_id)}
                  >
                    Rediger melodi, notar og tempo
                  </Link>
                </>
              )}
            </p>
            {f.target_id === "scansion" && f.context.track_id && (
              <p>
                <Link
                  href={
                    "/sideinnhald?" +
                    new URLSearchParams({
                      site: "folkedans",
                      side:
                        "/melodi/" +
                        (f.context.group_id || f.context.track_id) +
                        "/heile-songen/",
                      felt:
                        "scansion-" +
                        (f.context.group_id || f.context.track_id),
                    })
                  }
                >
                  Rediger skanderinga
                </Link>
              </p>
            )}
            <p className="preserve-lines">{f.comment}</p>
            {f.context.excerpt && <blockquote>{f.context.excerpt}</blockquote>}
            {f.context.verse && <p>Vers {f.context.verse}</p>}
            {(f.contact_name || f.contact_email) && (
              <p>
                Kontakt: {f.contact_name} {f.contact_email}
                {f.wants_credit ? " · ønskjer kreditering" : ""}
              </p>
            )}
            <form action={decideSiteFeedbackAction} className="editor-form">
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="site" value={site} />
              <input type="hidden" name="path" value={p.side || ""} />
              <label>
                Status
                <select name="status" defaultValue={f.status}>
                  <option value="new">Ny</option>
                  <option value="reviewing">Under vurdering</option>
                  <option value="resolved">Følgd opp</option>
                  <option value="rejected">Avvist</option>
                </select>
              </label>
              <label>
                Redaksjonsnotat
                <textarea
                  name="decision"
                  defaultValue={f.decision}
                  maxLength={2000}
                />
              </label>
              <button>Lagre vurdering</button>
            </form>
          </article>
        ))}
        {feedback.length === 200 && (
          <p>Viser dei 200 nyaste tilbakemeldingane.</p>
        )}
      </section>
    </>
  );
}
