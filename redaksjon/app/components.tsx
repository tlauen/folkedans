import Link from "next/link";
import type { Proposal } from "@/lib/domain";
import { kindNames, statuses } from "@/lib/domain";
export function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {children}
    </div>
  );
}
export function Messages({ error, saved }: { error?: string; saved?: string }) {
  return (
    <>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      {saved && (
        <div className="notice" role="status">
          Endringa er lagra.
        </div>
      )}
    </>
  );
}
export function ChangeList({ items }: { items: Proposal[] }) {
  return items.length ? (
    <div className="case-list">
      {items.map((p) => (
        <Link className="case-row" key={p.id} href={"/framlegg/" + p.id}>
          <span>
            <strong>{p.payload.label || "Framlegg utan namn"}</strong>
            <small>
              {p.action === "merge"
                ? "Samanslåing"
                : p.action === "split"
                  ? "Deling"
                  : p.action === "create"
                    ? "Ny oppføring"
                    : "Endra opplysningar"}{" "}
              ·{" "}
              {new Date(p.created_at).toLocaleDateString("nn-NO", {
                timeZone: "Europe/Oslo",
              })}
            </small>
          </span>
          <span>{kindNames[p.kind]}</span>
          <span className="pill">{statuses[p.status] || p.status}</span>
          <span aria-hidden="true">→</span>
        </Link>
      ))}
    </div>
  ) : (
    <div className="notice">
      <h2>Ingen framlegg her enno</h2>
      <p>
        Du kan også arbeide direkte i <Link href="/register">registera</Link>.
      </p>
    </div>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="omslag">
        <p>
          <strong>folkedans.net</strong>
        </p>
        <p>Innhaldet er samla og redigert for formidlingsføremål.</p>
        <p>Har du spørsmål om eit framlegg, ta vare på saksnummeret.</p>
        <a href="https://folkedans.net/om/">Om folkedans.net</a>
      </div>
    </footer>
  );
}
