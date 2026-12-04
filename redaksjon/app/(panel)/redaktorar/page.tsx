import { requireEditor } from "@/lib/auth";
import { rows } from "@/lib/db";
import {
  kindNames,
  editorialSiteNames,
  mayManageEditors,
  type Editor,
} from "@/lib/domain";
import { changeEditor } from "@/app/actions";
import { PageTitle, Messages } from "@/app/components";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Editors({
  searchParams,
}: {
  searchParams: Promise<{ feil?: string; lagra?: string; id?: string }>;
}) {
  const u = await requireEditor();
  if (!mayManageEditors(u)) notFound();
  const q = await searchParams,
    items = await rows<Editor>("SELECT * FROM editors ORDER BY name");
  const selected = items.find((e) => e.id === q.id && e.id !== u.id);
  return (
    <>
      <PageTitle title="Redaktørar">
        <p>
          Vel kva redaksjon kvar person skal ha tilgang til. Tilgangane er
          uavhengige av kvarandre.
        </p>
      </PageTitle>
      <Messages error={q.feil} saved={q.lagra} />
      <form
        id="tilgang"
        key={selected?.id || "new"}
        className="card stack narrow"
        action={changeEditor}
      >
        <h2>
          {selected
            ? `Endre tilgang for ${selected.name}`
            : "Legg til redaktør"}
        </h2>
        {selected && <a href="/redaktorar">Legg til ein annan redaktør</a>}
        <label>
          Namn
          <input
            name="name"
            required
            maxLength={150}
            defaultValue={selected?.name || ""}
          />
        </label>
        <label>
          E-post
          <input
            name="email"
            type="email"
            required
            readOnly={Boolean(selected)}
            defaultValue={selected?.email || ""}
          />
        </label>
        <fieldset>
          <legend>Redaksjonar</legend>
          {Object.entries(editorialSiteNames).map(([key, label]) => (
            <label className="check" key={key}>
              <input
                type="checkbox"
                name="sites"
                value={key}
                defaultChecked={
                  selected?.sites.some((site) => site === key) || false
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input
            type="checkbox"
            name="can_publish_folkedans"
            defaultChecked={selected?.can_publish_folkedans || false}
          />
          Kan godkjenne notar, endre tempo og følgje opp meldingar på
          folkedans.net
        </label>
        <fieldset>
          <legend>Fagområde i Balladearkivet</legend>
          {Object.entries(kindNames).map(([key, label]) => (
            <label className="check" key={key}>
              <input
                type="checkbox"
                name="domains"
                value={key}
                defaultChecked={
                  selected
                    ? selected.domains.some((domain) => domain === key)
                    : true
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input
            type="checkbox"
            name="can_publish"
            defaultChecked={selected?.can_publish || false}
          />
          Kan publisere godkjende endringar til Balladearkivet
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="active"
            defaultChecked={selected?.active ?? true}
          />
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
              <th>Redaksjonar</th>
              <th>Fagområde i Balladearkivet</th>
              <th>Status</th>
              <th>Handling</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id}>
                <td>{e.name}</td>
                <td>{e.email}</td>
                <td>
                  {e.sites.map((site) => editorialSiteNames[site]).join(", ")}
                </td>
                <td>
                  {e.role === "admin"
                    ? "Administrator"
                    : e.domains.map((k) => kindNames[k]).join(", ")}
                </td>
                <td>{e.active ? "Aktiv" : "Deaktivert"}</td>
                <td>
                  {e.id === u.id ? (
                    <a href="/profil">Min profil</a>
                  ) : (
                    <a
                      href={`/redaktorar?id=${e.id}#tilgang`}
                      aria-label={`Endre tilgang for ${e.name}`}
                    >
                      Endre tilgang
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
