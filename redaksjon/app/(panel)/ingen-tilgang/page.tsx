import { requireEditor } from "@/lib/auth";
import { editorStartPage } from "@/lib/domain";
import { PageTitle } from "@/app/components";
export default async function NoAccess() {
  const user = await requireEditor();
  return (
    <>
      <PageTitle title="Du har ikkje tilgang til denne redaksjonen" />
      <p>Kontakt administrator dersom du treng tilgang.</p>
      <a href={editorStartPage(user)}>Til redaksjonen din</a>
    </>
  );
}
