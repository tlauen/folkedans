import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";
import { notFound } from "next/navigation";
import Link from "next/link";
import { rows } from "@/lib/db";
import { statuses } from "@/lib/domain";
import { PageTitle, Footer } from "@/app/components";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const token = (await cookies()).get("sak_" + id)?.value;
  if (!token) notFound();
  const p = (
    await rows<{
      follow_hash: string;
      status: string;
      decision: string;
      created_at: string;
    }>(
      "SELECT follow_hash,status,decision,created_at FROM changes WHERE id=$1",
      [id],
    )
  )[0];
  if (
    !p ||
    !timingSafeEqual(
      createHash("sha256").update(token).digest(),
      Buffer.from(p.follow_hash, "hex"),
    )
  )
    notFound();
  return (
    <>
      <main className="public-main narrow">
        <PageTitle eyebrow="Framlegget er motteke" title="Takk for hjelpa" />
        <p>
          Redaksjonen vurderer framlegget ditt. Du treng ikkje gjere meir no.
        </p>
        <div className="card">
          <p>
            <strong>Status:</strong> {statuses[p.status]}
          </p>
          <p>
            Saksnummer: <code>{id}</code>
          </p>
          {p.decision && (
            <>
              <h2>Tilbakemelding frå redaksjonen</h2>
              <p className="preserve">{p.decision}</p>
            </>
          )}
        </div>
        <p>
          Du kan opne denne sida i denne nettlesaren i 30 dagar for å sjå
          status. Ta vare på saksnummeret om du vil kontakte redaksjonen
          seinare.
        </p>
        <Link href="/bidra">Send eit nytt framlegg →</Link>
      </main>
      <Footer />
    </>
  );
}
