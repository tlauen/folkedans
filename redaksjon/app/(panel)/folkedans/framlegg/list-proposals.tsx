import { danceProposals, danceRows } from "@/lib/dances";
import { categoryNames } from "@/lib/dance-input";
import { decideDanceAction } from "@/app/dance-actions";
export default async function ListProposals({
  canPublish,
}: {
  canPublish: boolean;
}) {
  const [proposals, all] = await Promise.all([danceProposals(), danceRows()]);
  return (
    <section>
      <h2>Framlegg til listene</h2>
      {!proposals.length && <p>Ingen uhandsama listeframlegg.</p>}
      {proposals.map((p) => (
        <article className="card" key={p.id}>
          <h3>{p.data.Namn}</h3>
          <p>
            {categoryNames[p.category]} ·{" "}
            {p.source === "google" ? "Frå Google" : "Frå redaksjonspanelet"} ·{" "}
            {p.action === "create"
              ? "Ny eller endra rad"
              : p.action === "delete"
                ? "Mogleg sletting"
                : "Endra opplysningar"}
          </p>
          <p className="preserve-lines">{p.reason}</p>
          {p.row_id && (
            <p>
              <a href={"/folkedans/lister/" + p.row_id}>Opne noverande rad →</a>
            </p>
          )}
          <dl>
            {Object.entries(p.data)
              .filter(([k, v]) => v !== (p.base[k] || "") || k === "Namn")
              .map(([k, v]) => (
                <div key={k}>
                  <dt>
                    <strong>{k}</strong>
                  </dt>
                  <dd className="preserve-lines">
                    {p.base[k] && (
                      <>
                        Før: {p.base[k]}
                        <br />
                      </>
                    )}
                    Framlegg: {v || "Tomt"}
                    {p.row_id &&
                      all.find((r) => r.id === p.row_id)?.data[k] !==
                        p.base[k] && (
                        <>
                          <br />
                          No i redaksjonen:{" "}
                          {all.find((r) => r.id === p.row_id)?.data[k] ||
                            "Tomt"}
                        </>
                      )}
                  </dd>
                </div>
              ))}
          </dl>
          {canPublish && (
            <form action={decideDanceAction} className="editor-form">
              <input type="hidden" name="id" value={p.id} />
              {!p.row_id && p.source === "google" && (
                <label>
                  Rada høyrer til
                  <select name="target" defaultValue="">
                    <option value="">Opprett som ny rad</option>
                    {all
                      .filter((r) => r.category === p.category)
                      .map((r) => (
                        <option key={r.id} value={r.id + "~" + r.version}>
                          {r.data.Namn} · {r.data.Kjelde} · {r.data.Sidetal}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label>
                Avgjerd
                <select name="status" required>
                  <option value="approved">Godkjenn</option>
                  <option value="rejected">Avvis</option>
                </select>
              </label>
              <label>
                Grunngjeving
                <textarea name="decision" maxLength={2000} />
              </label>
              <button>Lagre avgjerd</button>
            </form>
          )}
        </article>
      ))}
      {proposals.length === 200 && (
        <p>
          Viser dei 200 eldste opne listeframlegga. Handsam desse for å sjå
          fleire.
        </p>
      )}
    </section>
  );
}
