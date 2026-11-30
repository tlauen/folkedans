# Redaksjon for Balladearkivet

Eiga Next.js-app for Vercel. Den vanlege nettstaden held fram på GitHub Pages.
Appen brukar dei offentlege arkivregistera, PostgreSQL og Neon Auth med eingongskode.
Berre aktive redaktørar som administrator har lagt til, får tilgang. Kontoen blir
kontrollert på serveren ved kvar skrivehandling, også etter at ei økt er oppretta.

## Lokal køyring

Bruk Node 24 eller nyare. Køyr `npm ci`, kopier `.env.example` til `.env.local`,
og fyll inn dei private verdiane. `ADMIN_EMAIL` er berre brukt ved førstegongsoppsett.
Køyr `node --env-file=.env.local --experimental-strip-types scripts/migrate.ts`
for å opprette skjema, importere offentlege register og opprette administratoren.
Importen overskriv ikkje eksisterande redaksjonsendringar. Deretter `npm run dev`.

`npm test` kontrollerer fagtilgang og validering. `npm run build` kontrollerer
TypeScript og produksjonsbygg. Innlogging og databasehandlingar krev ekte
leverandøroppsett og må i tillegg prøvast mot ei testgrein før ordinær bruk.

## Arbeidsflyt

- Publikum sender framlegg utan konto; namn og e-post er valfrie. Kreditering krev
  avkryssing og namn. Kontaktopplysningar er berre synlege for redaksjonen.
- Redaktørar kan rette, slå saman, dele og opprette oppføringar direkte i registeret.
- I person-, kjelde- og geografiregisteret kan redaktøren velje fleire søketreff
  og samle dei til éi oppføring, med felles opplysningar tilpassa registertypen. Alle kjeldeformer
  og originaltekstar blir bevarte. Samanslåinga blir lagra og kan opphevast som éi avgjerd.
- Godkjende avgjerder blir tekne inn av administrator eller ein redaktør med
  publiseringsrett. Versjonskontroll stoppar gamle framlegg dersom registeret er endra.
- Samanslåing flyttar koplingar, men bevarer originaltekst og namneformer.
  Oppheving blir stoppa dersom seinare endringar byggjer på avgjerda.
- Administrator legg til eller deaktiverer redaktørar og avgrensar fagområde.
  Det blir ikkje sendt invitasjonar automatisk; administrator deler innloggingslenkja.

## Publisering og personvern

«Godkjent» betyr at saka er fagleg godkjend. «Publiser til Balladearkivet» tek
endringa inn i registeret og bestiller automatisk publisering. «Publisert i
Balladearkivet» blir først sett etter kontroll av dei faktisk utlagde dataa.
Dobbeltinnsending frå same redaktør gir same sak, og forelda framlegg blir merkte
som erstatta med lenkje til den nyare avgjerda.

Publiseringsjobben køyrer i `.github/workflows/publiser-balladearkivet.yml` og
sjekkar ein bufra ja/nei-status om lag kvart femte minutt. Det hindrar at ei tom
kø held Neon-databasen vaken. Ventetida kan bli lengre når GitHub har kø. Jobben
kan også startast manuelt i GitHub Actions. GitHub kan deaktivere planlagde
jobbar etter 60 dagar utan aktivitet; administrator må då aktivere jobben att.

Jobben identifiserer seg med GitHub OIDC: rett repository-ID, main-grein,
workflow-fil, hending, signatur og audience blir kontrollerte. Ingen personleg
GitHub-token eller databasepassord er lagra i jobben eller kopierte til panelet.
Berre offentleg eigna registerfelt og uttrykkeleg samtykt kreditering blir
henta. Ein frosen versjon med kontrollsum blir bygd, validert, lagra i Git og
publisert med GitHub Pages. Originalkjeldene blir ikkje endra. Eldre nettadresser
blir haldne tilgjengelege. Personlege kontaktopplysningar blir aldri eksporterte.

Publisering av vanlege kodeendringar går gjennom `pages.yml`. Begge jobbane
brukar same kø slik at dei ikkje publiserer over kvarandre. GitHub Pages må ha
**GitHub Actions** som byggjekjelde. Domenet er framleis folkedans.net.
Feil gir feilstatus og nytt automatisk forsøk. Ein jobb må vise rett
publiserings-ID og rett kontrollsum på den offentlege sida før status blir endra.
Oppheving av ei avgjerd blir også køyrd gjennom denne publiseringa.

Kontaktdata blir lagra i databasen saman med saka. Før offentleg lansering må eigaren
fastsetje og publisere lagringstid, kontakt for sletting og rutine for backup/sletting.
Neon Auth må ha godkjende app-adresser og aktivert e-postkode. Bruk eigne databasegreiner
og auth-oppsett til testing; ikkje kople førehandsvisingar til produksjonsdata.

Ingen ekte e-postadresser, tilgangsnøklar eller databasepassord skal inn i Git.
