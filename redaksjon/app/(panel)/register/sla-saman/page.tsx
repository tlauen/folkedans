import { notFound } from "next/navigation";
import Link from "next/link";
import { requireEditor } from "@/lib/auth";
import { getEntity, entityLinks } from "@/lib/store";
import { mayEdit, type Entity } from "@/lib/domain";
import { PageTitle } from "@/app/components";
import MergeForm from "./merge-form";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const user = await requireEditor();
  if (!mayEdit(user, "place")) notFound();
  const p = await searchParams;
  const ids = [...new Set((p.ids || "").split(",").filter(Boolean))];
  if (
    ids.length < 2 ||
    ids.length > 100 ||
    ids.some((id) => !/^[a-zA-Z0-9-]{1,80}$/.test(id))
  )
    notFound();
  const found = await Promise.all(ids.map((id) => getEntity(id)));
  if (found.some((e) => !e || !e.active || e.kind !== "place")) notFound();
  const entities = found as Entity[];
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
      <Link href="/register?kind=place">← Geografi</Link>
      <PageTitle
        eyebrow="Geografi · Samanslåing"
        title="Éin stad, fleire skrivemåtar"
      >
        <p>
          Samle {entities.length} oppføringar og {links.length}{" "}
          oppskriftskoplingar. Vel kva oppføring som skal behaldast, og skriv
          dei felles stadopplysningane.
        </p>
      </PageTitle>
      <MergeForm entities={entities} links={links} />
    </>
  );
}
