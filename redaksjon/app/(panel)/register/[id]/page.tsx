import { notFound } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { getEntity, entityLinks } from "@/lib/store";
import { mayEdit, roleNames } from "@/lib/domain";
import { PageTitle } from "@/app/components";
import ProposalForm from "@/app/proposal-form";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireEditor("balladearkivet");
  const { id } = await params;
  const entity = await getEntity(id);
  if (!entity || !mayEdit(user, entity.kind)) notFound();
  const links = await entityLinks(id);
  return (
    <>
      <PageTitle eyebrow="Register" title={entity.label}>
        <p>
          {links.length} kjeldetilvisingar · Versjon {entity.version}
        </p>
      </PageTitle>
      {!entity.active ? (
        <p className="notice">
          Oppføringa er ikkje aktiv.{" "}
          {entity.merged_into && (
            <a href={"/register/" + entity.merged_into}>
              Opne oppføringa ho er slått saman med.
            </a>
          )}
        </p>
      ) : (
        <ProposalForm entity={entity} kind={entity.kind} direct links={links} />
      )}
      <details className="card">
        <summary>Oppskrifter og originaltekst ({links.length})</summary>
        {links.map((l) => (
          <p key={l.record_id + l.role}>
            <a
              href={"https://folkedans.net" + l.url}
              target="_blank"
              rel="noreferrer"
            >
              {l.title}
            </a>
            <small>
              {roleNames[l.role]} · {l.raw}
            </small>
          </p>
        ))}
      </details>
    </>
  );
}
