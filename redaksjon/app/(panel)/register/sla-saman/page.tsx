import { notFound } from "next/navigation";
import Link from "next/link";
import { requireEditor } from "@/lib/auth";
import { getEntity, entityLinks } from "@/lib/store";
import { mayEdit, kindNames, type Entity } from "@/lib/domain";
import { PageTitle } from "@/app/components";
import MergeForm from "./merge-form";
import { mergeCopy } from "@/lib/merge-copy";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const user = await requireEditor("balladearkivet");
  const p = await searchParams;
  const ids = [...new Set((p.ids || "").split(",").filter(Boolean))];
  if (
    ids.length < 2 ||
    ids.length > 100 ||
    ids.some((id) => !/^[a-zA-Z0-9-]{1,80}$/.test(id))
  )
    notFound();
  const found = await Promise.all(ids.map((id) => getEntity(id)));
  const kind = found[0]?.kind;
  if (
    !kind ||
    !mayEdit(user, kind) ||
    found.some((e) => !e || !e.active || e.kind !== kind)
  )
    notFound();
  const entities = found as Entity[];
  const copy = mergeCopy[kind];
  const links = (
    await Promise.all(
      entities.map(async (e) =>
        (await entityLinks(e.id)).map((l) => ({
          ...l,
          entity_id: e.id,
          entity_label: e.label,
        })),
      ),
    )
  ).flat();
  return (
    <>
      <Link href={"/register?kind=" + kind}>← {kindNames[kind]}</Link>
      <PageTitle
        eyebrow={kindNames[kind] + " · Samanslåing"}
        title={copy.title}
      >
        <p>
          Samle {entities.length} oppføringar og {links.length}{" "}
          oppskriftskoplingar. Vel kva oppføring som skal behaldast, og skriv
          felles opplysningar for den samla oppføringa.
        </p>
      </PageTitle>
      <MergeForm entities={entities} links={links} />
    </>
  );
}
