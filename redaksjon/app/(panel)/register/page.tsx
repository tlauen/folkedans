import { listEntities } from "@/lib/store";
import { kindNames, type Kind, mayEdit } from "@/lib/domain";
import { requireEditor } from "@/lib/auth";
import { PageTitle } from "@/app/components";
import GeographyResults from "./geography-results";
export const dynamic = "force-dynamic";
export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kind?: string; side?: string }>;
}) {
  const user = await requireEditor(),
    q = await searchParams,
    kind = q.kind && q.kind in kindNames ? (q.kind as Kind) : undefined,
    page = Math.max(1, Number(q.side) || 1),
    items = await listEntities(q.q || "", kind, page);
  return (
    <>
      <PageTitle title="Register">
        <p>
          Arbeid direkte med personar, kjelder og geografi. Du treng ikkje sende
          eit framlegg til deg sjølv.
        </p>
      </PageTitle>
      <nav className="tabs">
        <a href="/register" className={!kind ? "selected" : ""}>
          Alle
        </a>
        {Object.entries(kindNames).map(([k, n]) => (
          <a
            key={k}
            href={"/register?kind=" + k}
            className={kind === k ? "selected" : ""}
          >
            {n}
          </a>
        ))}
      </nav>
      <form className="toolbar">
        <input type="hidden" name="kind" value={kind || ""} />
        <label>
          Søk etter namn eller namneform
          <input name="q" defaultValue={q.q || ""} />
        </label>
        <button>Søk</button>
        {kind && mayEdit(user, kind) && (
          <a className="button secondary" href={"/register/ny?kind=" + kind}>
            Opprett ny oppføring
          </a>
        )}
      </form>
      {kind === "place" && mayEdit(user, "place") ? (
        <GeographyResults key={(q.q || "") + page} items={items} />
      ) : (
        <>
          <div className="register-list">
            {items.map((e) => (
              <a className="register-row" key={e.id} href={"/register/" + e.id}>
                <span>
                  <strong>{e.label}</strong>
                  <small>
                    {kindNames[e.kind]} · {e.aliases.length} opphavlege former
                  </small>
                </span>
                <span>{e.count} koplingar →</span>
              </a>
            ))}
          </div>
        </>
      )}
      {!items.length && <p>Ingen oppføringar passa søket.</p>}
      <nav className="pagination" aria-label="Registersider">
        {page > 1 && (
          <a
            href={
              "?" +
              new URLSearchParams({
                q: q.q || "",
                kind: kind || "",
                side: String(page - 1),
              })
            }
          >
            ← Førre side
          </a>
        )}
        {items.length === 40 && (
          <a
            href={
              "?" +
              new URLSearchParams({
                q: q.q || "",
                kind: kind || "",
                side: String(page + 1),
              })
            }
          >
            Neste side →
          </a>
        )}
      </nav>
    </>
  );
}
