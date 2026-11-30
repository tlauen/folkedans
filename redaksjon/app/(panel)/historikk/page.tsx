import { requireEditor } from "@/lib/auth";
import { auditLog } from "@/lib/store";
import { PageTitle } from "@/app/components";
export const dynamic = "force-dynamic";
export default async function History() {
  const user = await requireEditor();
  const log = await auditLog(undefined, user.domains, user.role === "admin");
  return (
    <>
      <PageTitle title="Historikk">
        <p>Avgjerder og tilgangsendringar som kan etterprøvast.</p>
      </PageTitle>
      <ol className="history">
        {log.map((e) => (
          <li key={e.id}>
            <strong>{e.event}</strong>
            <p>
              {e.name || "Bidragsytar"} ·{" "}
              {new Date(e.created_at).toLocaleString("nn-NO", {
                timeZone: "Europe/Oslo",
              })}
            </p>
            <p>{e.note}</p>
            {e.change_id && (
              <a href={"/framlegg/" + e.change_id}>Opne saka →</a>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
