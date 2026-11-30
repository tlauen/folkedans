import { requireEditor } from "@/lib/auth";
import { listChanges } from "@/lib/store";
import { PageTitle, ChangeList } from "@/app/components";
export const dynamic = "force-dynamic";
export default async function Publish() {
  const u = await requireEditor(),
    items = (await listChanges("approved")).filter(
      (p) => u.role === "admin" || u.domains.includes(p.kind),
    );
  return (
    <>
      <PageTitle title="Publiseringskø">
        <p>
          Godkjende endringar som er klare til å bli tekne inn i
          redaksjonsregisteret.
        </p>
      </PageTitle>
      <ChangeList items={items} />
      <section className="card">
        <h2>Publisering til folkedans.net</h2>
        <p>
          Endringar som er tekne inn i registeret kan eksporterast som ei
          offentleg publiseringspakke. Pakken inneheld namnekoplingar, stad- og
          kjeldeopplysningar og godkjende krediteringar. Han inneheld ikkje
          e-post eller private brukaropplysningar.
        </p>
        {(u.role === "admin" || (u.can_publish && u.domains.length === 3)) && (
          <a className="button secondary" href="/api/eksport">
            Last ned publiseringspakke
          </a>
        )}
        <p className="muted">
          Automatisk overføring til nettstaden er ikkje kopla til enno.
          Nedlasting av pakken publiserer ikkje noko på folkedans.net.
        </p>
      </section>
    </>
  );
}
