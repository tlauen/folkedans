import type { Kind } from "./domain";

// Felles forklaringar i bidragsskjema, direkte redigering og samanslåing.
export const fieldHelp: Record<Kind, Record<string, string>> = {
  place: {
    bygd: "Bygda eller det lokale stadnamnet, til dømes Austad. Kommune og fylke har eigne felt nedanfor.",
    dagensKommune:
      "Kommunen staden ligg i i dag, til dømes Bygland. Eldre kommunenamn kan forklarast i merknaden.",
    distrikt:
      "Dalføret eller distriktet staden høyrer til, til dømes Setesdal.",
    historiskFylke:
      "Fylkesnamnet som er brukt i kjelda eller var gjeldande då oppskrifta vart laga, til dømes Aust-Agder.",
    dagensFylke:
      "Fylket staden høyrer til i dag. La feltet stå tomt dersom du ikkje veit.",
    historiskOmrade:
      "Eit eldre områdenamn som ikkje passar i dei andre felta. Feltet kan vere fylt frå den opphavlege registreringa; vurder om opplysninga heller høyrer til under distrikt eller historisk fylke.",
    identifikator:
      "Ein stadnamn-ID eller ei lenkje til ei kjelde som identifiserer staden, til dømes Kartverket sitt stadnamnregister eller ei lokalhistorisk kjelde. La feltet stå tomt om du ikkje har ei slik tilvising.",
    merknad:
      "Utfyllande opplysningar, til dømes eldre kommunegrenser, uvisse eller at fleire stader har same namn. Grunngjevinga for endringa skriv du under fagleg grunnlag.",
  },
  person: {
    roller:
      "Kva personen gjorde, til dømes innsamlar, oppskrivar, songar eller tradisjonsberar. Same person kan ha fleire roller.",
    levetid:
      "Fødselsår og dødsår dersom dei er kjende. Marker usikre årstal med «ca.».",
    identifikator:
      "Ein ID eller ei lenkje som identifiserer personen, til dømes ein katalogpost eller ein biografi. La feltet stå tomt om du ikkje har ei slik tilvising.",
    merknad:
      "Opplysningar som hjelper med å skilje personen frå andre med liknande namn, eller forklarer uvisse.",
  },
  source: {
    arkiv: "Arkivet eller institusjonen som oppbevarer originalmaterialet.",
    samling:
      "Namnet på samlinga kjelda høyrer til. Arkivet kan ha fleire samlingar.",
    bok: "Tittelen på boka, manuskriptet eller publikasjonen det blir vist til.",
    band: "Band- eller delnummer dersom verket har fleire delar, til dømes «Band II».",
    utgåve:
      "Utgåvenummer og/eller utgjevingsår. Dette hjelper med å skilje ulike utgåver av same verk.",
    identifikator:
      "Ei lenkje til katalogposten, eit ISBN eller ein arkivsignatur som gjer kjelda mogleg å finne att.",
    merknad:
      "Utfyllande opplysningar om kjelda eller uvisse i registreringa. Dokumentasjon for sjølve endringa skriv du under grunngjeving og kjelder.",
  },
};
