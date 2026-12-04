import { requireEditor } from "@/lib/auth";
import { musicXmlPrompt } from "@/lib/musicxml-prompt";
import { PageTitle } from "@/app/components";
import Prompt from "./prompt";
export default async function StandardPrompt() {
  await requireEditor("folkedans");
  return (
    <>
      <PageTitle title="Standardprompt for MusicXML">
        <p>
          Felles instruks for å lage kjeldetru noteavskrifter og skandering til
          folkedans.net.
        </p>
      </PageTitle>
      <section className="card">
        <p>
          Kopier prompten til KI-verktøyet du brukar. Fyll inn songnamn, kjelde,
          trykte sidetal og omfang, og legg ved kjeldebileta eller lenkje til
          boka.
        </p>
        <p>
          Kontroller resultatet mot kjelda og prøvelytt før du godkjenner ei ny
          notefil.
        </p>
        <Prompt text={musicXmlPrompt} />
      </section>
    </>
  );
}
