import { requireEditor } from "@/lib/auth";
import { mayAccessSite } from "@/lib/domain";
import { PageTitle } from "@/app/components";
export default async function Overview() {
  const user = await requireEditor();
  return (
    <>
      <PageTitle title="Redaksjon">
        <p>Vel redaksjonen du vil arbeide i.</p>
      </PageTitle>
      {mayAccessSite(user, "folkedans") && (
        <section className="card">
          <h2>folkedans.net</h2>
          <p>Melodiar, noteavspeling og skandering.</p>
          <a className="button" href="/folkedans/framlegg">
            Opne redaksjonen for folkedans.net
          </a>
        </section>
      )}
      {mayAccessSite(user, "balladearkivet") && (
        <section className="card">
          <h2>Balladearkivet</h2>
          <p>Framlegg, register, lydopptak og publisering av arkivet.</p>
          <a className="button" href="/framlegg">
            Opne redaksjonen for Balladearkivet
          </a>
        </section>
      )}
    </>
  );
}
