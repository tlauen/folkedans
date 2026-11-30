import { requireEditor } from "@/lib/auth";
import { rows } from "@/lib/db";
import { kindNames, type Editor } from "@/lib/domain";
import { changeEditor } from "@/app/actions";
import { PageTitle, Messages } from "@/app/components";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Editors({
  searchParams,
}: {
  searchParams: Promise<{ feil?: string; lagra?: string }>;
}) {
  const u = await requireEditor();
  if (u.role !== "admin") notFound();
  const q = await searchParams,
    items = await rows<Editor>("SELECT * FROM editors ORDER BY name");
  return (
    <>
      <PageTitle title="Redaktørar">
        <p>Gi fagfolk tilgang til å vurdere og rette registera.</p>
      </PageTitle>
      <Messages error={q.feil} saved={q.lagra} />
      <form className="card stack narrow" action={changeEditor}>
        <h2>Legg til eller oppdater tilgang</h2>
        <label>
          Namn
          <input name="name" required maxLength={150} />
        </label>
        <label>
          E-post
          <input name="email" type="email" required />
        </label>
        <fieldset>
          <legend>Fagområde</legend>
          {Object.entries(kindNames).map(([key, label]) => (
            <label className="check" key={key}>
              <input
                type="checkbox"
                name="domains"
                value={key}
                defaultChecked
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input type="checkbox" name="can_publish" />
          Kan publisere godkjende endringar til Balladearkivet
        </label>
        <label className="check">
          <input type="checkbox" name="active" defaultChecked />
          Aktiv tilgang
        </label>
        <button>Lagre tilgang</button>
        <p className="muted">
          Redaktøren loggar inn med eingongskode. Del adressa til
          innloggingssida med personen når tilgangen er lagra.
        </p>
      </form>
      <h2>Tilgangar</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Namn</th>
              <th>E-post</th>
              <th>Fagområde</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id}>
                <td>{e.name}</td>
                <td>{e.email}</td>
                <td>
                  {e.role === "admin"
                    ? "Administrator"
                    : e.domains.map((k) => kindNames[k]).join(", ")}
                </td>
                <td>{e.active ? "Aktiv" : "Deaktivert"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
