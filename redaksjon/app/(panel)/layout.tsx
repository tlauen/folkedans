import { requireEditor } from "@/lib/auth";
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
          <a href="/framlegg">Framlegg</a>
          <a href="/register">Register</a>
          <a href="/publisering">Publisering</a>
          <a href="/historikk">Historikk</a>
          <a href="/lydopptak">Lydopptak</a>
          <a href="/melodiar">Melodiar</a>
          {user.role === "admin" && <a href="/redaktorar">Redaktørar</a>}
        </nav>
        <div className="profile">
          <strong>{user.name}</strong>
          <p>{user.role === "admin" ? "Administrator" : "Fagredaktør"}</p>
          <a href="/logg-ut">Logg ut</a>
        </div>
      </aside>
      <main className="workspace">{children}</main>
    </div>
  );
}
