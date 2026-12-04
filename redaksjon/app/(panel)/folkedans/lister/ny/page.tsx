import { categoryInput } from "@/lib/dance-input";
import { requireEditor } from "@/lib/auth";
import { PageTitle } from "@/app/components";
import DanceForm from "../dance-form";
export default async function New({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  await requireEditor("folkedans");
  const q = await searchParams;
  const category = categoryInput.safeParse(q.kategori);
  return (
    <>
      <PageTitle title="Ny rad i listene">
        <p>Oppføringa blir synleg etter godkjenning og publisering.</p>
      </PageTitle>
      <section className="card narrow">
        <DanceForm category={category.success ? category.data : undefined} />
      </section>
    </>
  );
}
