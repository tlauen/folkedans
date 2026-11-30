import type { Kind } from "./domain";

// Same arbeidsflyt, med språk og felt som passar til kvart register.
export const mergeCopy: Record<
  Kind,
  {
    title: string;
    fields: string;
    name: string;
    nameHelp: string;
    selectionHelp: string;
    reason: string;
    reasonHelp: string;
    summaryFields: string[];
  }
> = {
  place: {
    title: "Éin stad, fleire skrivemåtar",
    fields: "Felles stadopplysningar",
    name: "Namn på staden",
    nameHelp:
      "Namnet som skal visast i registeret, til dømes «Austad». Kommune, distrikt og fylke har eigne felt. Dei gamle namneformene blir tekne vare på.",
    selectionHelp:
      "Vel oppføringane som viser til same stad. Sjå også på originalformene og området; like stadnamn kan vise til ulike stader.",
    reason: "Kvifor er dette same stad?",
    reasonHelp:
      "Forklar kva som viser at oppføringane viser til éin stad. Nemn gjerne skilnader i skrivemåte eller geografiske opplysningar. Minst ti teikn.",
    summaryFields: [
      "dagensKommune",
      "distrikt",
      "historiskFylke",
      "historiskOmrade",
    ],
  },
  person: {
    title: "Éin person, fleire namneformer",
    fields: "Felles personopplysningar",
    name: "Fullt namn",
    nameHelp:
      "Namnet personen skal førast under, til dømes «Sophus Bugge». Forkortingar og andre namneformer frå dei valde oppføringane blir tekne vare på.",
    selectionHelp:
      "Vel oppføringane som viser til same person. Like namn eller initialar er ikkje nok; sjå også på roller, levetid og kjelder.",
    reason: "Kvifor er dette same person?",
    reasonHelp:
      "Forklar kva som knyter namneformene til same person. Vis gjerne til roller, levetid eller kjeldebelegg. Minst ti teikn.",
    summaryFields: ["roller", "levetid"],
  },
  source: {
    title: "Éi kjelde, fleire registreringar",
    fields: "Felles kjeldeopplysningar",
    name: "Namn / tittel på kjelda",
    nameHelp:
      "Namnet på kjelda eller samlinga som skal visast i registeret. Arkiv, bok, band og utgåve har eigne felt. Originale signaturar og skrivemåtar blir tekne vare på.",
    selectionHelp:
      "Vel oppføringane som viser til same kjelde, samling eller utgåve. Sjå på arkiv, tittel, band og årstal før du slår saman.",
    reason: "Kvifor er dette same kjelde?",
    reasonHelp:
      "Forklar kvifor registreringane viser til same kjelde, samling eller utgåve, og kva skilnader som berre er skrivemåtar. Minst ti teikn.",
    summaryFields: ["arkiv", "samling", "bok", "band", "utgåve"],
  },
};
