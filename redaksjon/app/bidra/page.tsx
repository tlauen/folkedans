import Link from "next/link";
import { notFound } from "next/navigation";
import { configured } from "@/lib/db";
import { catalog } from "@/lib/catalog";
import {
  listEntities,
  getEntity,
  entityLinks,
  contributionRecord,
} from "@/lib/store";
import { kinds, kindNames, roleNames, type Kind } from "@/lib/domain";
import { PageTitle, Footer } from "@/app/components";
import ProposalForm from "@/app/proposal-form";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    kind?: string;
    q?: string;
    id?: string;
    ny?: string;
    oppskrift?: string;
    tilbakemelding?: string;
  }>;
}) {
  const p = await searchParams;
  const kind = kinds.includes(p.kind as Kind) ? (p.kind as Kind) : "person";
  const ready = configured();
  const record =
    p.oppskrift && ready ? await contributionRecord(p.oppskrift) : null;
  const recordFeedback = p.tilbakemelding === "1";
  if (p.oppskrift && ready && !record) notFound();
  const entity = p.id
    ? ready
      ? await getEntity(p.id)
      : catalog().find((e) => e.id === p.id)
    : undefined;
  if (p.id && (!entity || !entity.active)) notFound();
  const results = ready
    ? await listEntities(p.q || "", kind)
    : catalog(p.q || "", kind).slice(0, 40);
  return (
    <>
      <main className="public-main">
        <Link href="https://folkedans.net/ballade/">← Balladearkivet</Link>
        <PageTitle
          eyebrow="Hjelp oss å rydde i arkivet"
          title={
            recordFeedback
              ? "Meld frå om feil i balladetittel eller TSB"
              : "Bidra med kunnskapen din"
          }
        >
          {recordFeedback ? (
            <p>
              Hjelp oss med å rette balladetitlar og TSB-nummer. Redaksjonen
              vurderer meldinga før arkivet eventuelt blir endra.
            </p>
          ) : (
            <p>
              Veit du kven ein person er, kvar ei oppskrift kjem frå, eller kva
              kjelde som er brukt? Send eit framlegg. Fagfolk i redaksjonen
              vurderer det.
            </p>
          )}
        </PageTitle>
        {!ready && (
          <p className="notice">
            Innsending er ikkje opna enno. Du kan sjå oppføringane, men
            innlogging og lagring ventar på tilkopling til databasen.
          </p>
        )}
        {record && (
          <section className="card" aria-label="Oppskrifta bidraget gjeld">
            <p className="eyebrow">Gjeld denne oppskrifta</p>
            <h2>
              <a href={"https://folkedans.net" + record.url}>
                {record.title} · oppskrift{" "}
                {/oppskrift(\d+)/.exec(record.url)?.[1]}
              </a>
            </h2>
            {!entity && !p.ny && !recordFeedback && (
              <>
                <p>Kva opplysningar vil du føreslå ei endring i?</p>
                <div className="case-list">
                  {record.entries.map((e) => (
                    <Link
                      className="case-row"
                      key={e.role}
                      href={
                        "/bidra?" +
                        new URLSearchParams({
                          id: e.id,
                          kind: e.kind,
                          oppskrift: record.url,
                        })
                      }
                    >
                      <span>
                        <small>{roleNames[e.role]}</small>
                        <strong>{e.label}</strong>
                        <small>Originaltekst: {e.raw}</small>
                      </span>
                      <span>Føreslå endring →</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
            {!recordFeedback && (
              <p>
                <Link
                  href={
                    "/bidra?" +
                    new URLSearchParams({
                      oppskrift: record.url,
                      tilbakemelding: "1",
                    })
                  }
                >
                  Meld frå om feil på tittel eller TSB-nummer
                </Link>
              </p>
            )}
          </section>
        )}
        {record && recordFeedback ? (
          <ProposalForm kind="person" recordFeedback={record} />
        ) : entity || p.ny ? (
          <>
            <Link
              href={
                record
                  ? "/bidra?" + new URLSearchParams({ oppskrift: record.url })
                  : "/bidra?kind=" + kind
              }
            >
              ← Vel ei anna oppføring
            </Link>
            {ready ? (
              <ProposalForm
                initialEvidence={
                  record
                    ? "Gjeld oppskrifta: https://folkedans.net" + record.url
                    : ""
                }
                entity={entity || undefined}
                kind={entity?.kind || kind}
                links={entity ? await entityLinks(entity.id) : []}
              />
            ) : (
              <h2>{entity?.label || "Ny oppføring"}</h2>
            )}
          </>
        ) : record ? null : (
          <>
            <nav className="tabs" aria-label="Type oppføring">
              {kinds.map((k) => (
                <Link
                  key={k}
                  aria-current={k === kind ? "page" : undefined}
                  href={"/bidra?kind=" + k}
                >
                  {kindNames[k]}
                </Link>
              ))}
            </nav>
            <form className="search-form">
              <input type="hidden" name="kind" value={kind} />
              <label htmlFor="sok">Finn ei oppføring</label>
              <div className="actions">
                <input
                  id="sok"
                  name="q"
                  type="search"
                  defaultValue={p.q}
                  placeholder="Namn, skrivemåte eller kjelde"
                />
                <button>Søk</button>
              </div>
            </form>
            <div className="case-list">
              {results.map((e) => (
                <Link
                  className="case-row"
                  key={e.id}
                  href={"/bidra?kind=" + kind + "&id=" + e.id}
                >
                  <span>
                    <strong>{e.label}</strong>
                    <small>{e.aliases.join(" · ")}</small>
                  </span>
                  <span>{e.count} oppskrifter →</span>
                </Link>
              ))}
            </div>
            {!results.length && <p>Ingen treff. Prøv ei anna skrivemåte.</p>}
            <p>
              Finst ikkje oppføringa?{" "}
              <Link href={"/bidra?kind=" + kind + "&ny=1"}>
                Føreslå ei ny oppføring
              </Link>
              .
            </p>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
