import { requireEditor } from "@/lib/auth";
import { PageTitle } from "@/app/components";
import DanceForm from "../dance-form";
export default async function New() {
  await requireEditor("folkedans");
  return (
    <>
      <PageTitle title="Ny rad i listene">
        <p>Oppføringa blir synleg etter godkjenning og publisering.</p>
      </PageTitle>
      <section className="card narrow">
        <DanceForm />
      </section>
    </>
  );
}
