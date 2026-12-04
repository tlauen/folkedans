import { requireEditor } from "@/lib/auth";
import { musicXmlPrompt, tuneMusicXmlPrompt } from "@/lib/musicxml-prompt";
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
          Kopier prompten til KI-verktøyet du brukar. Fyll inn song- eller
          slåttenamn, kjelde, trykte sidetal og omfang, og legg ved kjeldebileta
          eller lenkje til boka.
        </p>
        <p>
          Kontroller resultatet mot kjelda og prøvelytt før du godkjenner ei ny
          notefil.
        </p>
        <nav aria-label="Vel standardprompt">
          <a href="#songprompt">Songar og skandering</a>
          {" · "}
          <a href="#slatteprompt">Slåttar og dansemusikk</a>
        </nav>
      </section>
      <section className="card" id="songprompt">
        <h2>Songar og skandering</h2>
        <Prompt
          text={musicXmlPrompt}
          id="musicxml-songprompt"
          label="Songprompt"
          buttonLabel="Kopier songprompten"
        />
      </section>
      <section className="card" id="slatteprompt">
        <h2>Slåttar og dansemusikk</h2>
        <p>
          For turdans, runddans, bygdedans og 1900-talsdans. Instruksen legg
          særleg vekt på aksentuering, tempo, frasering og samspelet mellom
          musikken og dansen.
        </p>
        <p>
          MusicXML kan bevare meir musikalsk uttrykk enn spelaren gjengir.
          Kontroller støtta ved import og prøvelytt; ta vare på den fullstendige
          originalfila.
        </p>
        <Prompt
          text={tuneMusicXmlPrompt}
          id="musicxml-slatteprompt"
          label="Slåtteprompt"
          buttonLabel="Kopier slåtteprompten"
        />
        <p>
          Teknisk referanse:{" "}
          <a href="https://www.w3.org/2021/06/musicxml40/">
            MusicXML 4.0 frå W3C
          </a>
          .
        </p>
      </section>
    </>
  );
}
