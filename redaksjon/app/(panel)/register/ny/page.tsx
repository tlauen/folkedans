import { notFound } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { kinds, mayEdit, type Kind } from "@/lib/domain";
import { PageTitle } from "@/app/components";
import ProposalForm from "@/app/proposal-form";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const user = await requireEditor("balladearkivet");
  const { kind = "person" } = await searchParams;
  if (!kinds.includes(kind as Kind) || !mayEdit(user, kind as Kind)) notFound();
  return (
    <>
      <PageTitle title="Ny oppføring" />
      <ProposalForm kind={kind as Kind} direct />
    </>
  );
}
