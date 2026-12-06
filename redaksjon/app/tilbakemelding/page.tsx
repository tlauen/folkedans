import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { contentPage } from "@/lib/site-content";
import FeedbackForm from "./form";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ side?: string }>;
}) {
  const p = await searchParams,
    page = contentPage(p.side || "");
  if (!page) notFound();
  return (
    <main className="public-main">
      <a href={"https://folkedans.net" + p.side}>← Tilbake til sida</a>
      <h1>Gi tilbakemelding</h1>
      <h2>{page.title}</h2>
      <FeedbackForm
        path={p.side!}
        targets={page.blocks.map(({ id, label }) => ({ id, label }))}
        submission={randomUUID()}
      />
    </main>
  );
}
