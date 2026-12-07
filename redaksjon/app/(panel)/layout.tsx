import { requireEditor } from "@/lib/auth";
import { mayAccessSite, mayManageEditors } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function Panel({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireEditor();
  return (
    <div className="panel-layout">
      <aside className="sidebar">
        <p className="eyebrow">REDAKSJON</p>
        <nav aria-label="Redaksjonsmeny">
          {mayAccessSite(user, "folkedans") && (
            <section aria-labelledby="folkedans-nav">
              <h2 id="folkedans-nav">folkedans.net</h2>
              <a href="/folkedans/framlegg">Framlegg</a>
              <a href="/folkedans/lister">Lister</a>
              <a href="/sideinnhald?site=folkedans">Sideinnhald og tilbakemeldingar</a>
              <a href="/melodiar">Melodiar og skandering</a>
              <a href="/folkedans/historikk">Historikk</a>
              <a href="/folkedans/standardprompt">
                Standardprompt for MusicXML
              </a>
            </section>
          )}
          {mayAccessSite(user, "balladearkivet") && (
            <section aria-labelledby="ballade-nav">
              <h2 id="ballade-nav">Balladearkivet</h2>
              <a href="/framlegg">Framlegg</a>
              <a href="/register">Register</a>
              <a href="/sideinnhald?site=balladearkivet">Sideinnhald og tilbakemeldingar</a>
              <a href="/publisering">Publisering</a>
              <a href="/historikk">Historikk</a>
              <a href="/lydopptak">Lydopptak</a>
              <a href="/kjeldekoplingar">Kjeldekoplingar</a>
            </section>
          )}
          <section aria-labelledby="konto-nav">
            <h2 id="konto-nav">Konto</h2>
            <a href="/profil">Min profil</a>
            {mayManageEditors(user) && (
              <a href="/redaktorar">Redaktørar og tilgangar</a>
            )}
          </section>
        </nav>
        <div className="profile">
          <strong>{user.name}</strong>
          <p>{user.role === "admin" ? "Administrator" : "Redaktør"}</p>
          <a href="/logg-ut">Logg ut</a>
        </div>
      </aside>
      <main className="workspace">{children}</main>
    </div>
  );
}
