import { requireEditor } from "@/lib/auth";
import { editorialSiteNames } from "@/lib/domain";
import { PageTitle, Messages } from "@/app/components";
import { changeOwnName } from "@/app/profile-actions";
import EmailForm from "./email-form";
export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ feil?: string; lagra?: string; epost?: string }>;
}) {
  const user = await requireEditor(),
    q = await searchParams;
  return (
    <>
      <PageTitle title="Min profil">
        <p>Endre namnet og e-postadressa di.</p>
      </PageTitle>
      <Messages error={q.feil} saved={q.lagra} />
      {q.epost && (
        <p className="notice" role="status">
          E-postadressa er oppdatert. Bruk den nye adressa neste gong du loggar
          inn.
        </p>
      )}
      <section className="card narrow">
        <h2>Namn</h2>
        <form className="editor-form" action={changeOwnName}>
          <label>
            Namnet ditt
            <input
              name="name"
              autoComplete="name"
              required
              maxLength={150}
              defaultValue={user.name}
            />
          </label>
          <p>
            Namnet blir brukt i redaksjonen og ved kreditering av
            noteoppdateringar.
          </p>
          <button>Lagre namn</button>
        </form>
      </section>
      <section className="card narrow">
        <h2>E-postadresse</h2>
        <p>
          No brukar du <strong>{user.email}</strong>.
        </p>
        <EmailForm />
      </section>
      <section className="card narrow">
        <h2>Tilgangane dine</h2>
        <p>{user.sites.map((s) => editorialSiteNames[s]).join(" og ")}</p>
        <p>Kontakt administrator dersom du treng endra tilgang.</p>
      </section>
    </>
  );
}
