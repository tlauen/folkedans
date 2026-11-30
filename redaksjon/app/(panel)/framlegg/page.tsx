import { listChanges } from "@/lib/store";
import { requireEditor } from "@/lib/auth";
import { kindNames, type Kind } from "@/lib/domain";
import { PageTitle, ChangeList } from "@/app/components";
export const dynamic = "force-dynamic";
export default async function Cases({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; status?: string }>;
}) {
  const user = await requireEditor();
  const q = await searchParams;
  const kind = q.kind && q.kind in kindNames ? (q.kind as Kind) : undefined;
  const items = (await listChanges(q.status || "", kind)).filter(
    (p) => user.role === "admin" || user.domains.includes(p.kind),
  );
  return (
    <>
      <PageTitle title="Framlegg til vurdering">
        <p>Fagkunnskap som gjer arkivet lettare å finne fram i.</p>
      </PageTitle>
      <nav className="tabs" aria-label="Fagområde">
        <a className={!kind ? "selected" : ""} href="/framlegg">
          Alle
        </a>
        {Object.entries(kindNames).map(([k, n]) => (
          <a
            className={kind === k ? "selected" : ""}
            key={k}
            href={"/framlegg?kind=" + k}
          >
            {n}
          </a>
        ))}
      </nav>
      <form className="toolbar">
        <input type="hidden" name="kind" value={kind || ""} />
        <label>
          Status
          <select name="status" defaultValue={q.status || ""}>
            <option value="">Alle</option>
            <option value="new">Nye</option>
            <option value="reviewing">Under vurdering</option>
            <option value="needs_info">Treng dokumentasjon</option>
            <option value="approved">Godkjende</option>
            <option value="published">Tekne inn i registeret</option>
          </select>
        </label>
        <button className="secondary">Vis</button>
      </form>
      <ChangeList items={items} />
    </>
  );
}
