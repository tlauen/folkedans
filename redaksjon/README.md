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
- I geografiregisteret kan redaktøren velje fleire søketreff og samle dei til éi
  oppføring, med felles namn, kommune, distrikt og historisk fylke. Alle kjeldeformer
  og originaltekstar blir bevarte. Samanslåinga blir lagra og kan opphevast som éi avgjerd.
- Godkjende avgjerder blir tekne inn av administrator eller ein redaktør med
  publiseringsrett. Versjonskontroll stoppar gamle framlegg dersom registeret er endra.
- Samanslåing flyttar koplingar, men bevarer originaltekst og namneformer.
  Oppheving blir stoppa dersom seinare endringar byggjer på avgjerda.
- Administrator legg til eller deaktiverer redaktørar og avgrensar fagområde.
  Det blir ikkje sendt invitasjonar automatisk; administrator deler innloggingslenkja.

## Publisering og personvern

**Oppdatering av redaksjonsregisteret er ikkje publisering til folkedans.net.**
`/api/eksport` gir ei offentleg eigna JSON-fil til administrator eller ein redaktør
med publiseringsrett i alle fagområda. Ho inneheld godkjende registerendringar og
samtykt kreditering, aldri e-post, private namn eller innloggingsopplysningar.
Automatisk overføring og bruk av denne fila i den statiske bygginga er ikkje kopla til enno.

Kontaktdata blir lagra i databasen saman med saka. Før offentleg lansering må eigaren
fastsetje og publisere lagringstid, kontakt for sletting og rutine for backup/sletting.
Neon Auth må ha godkjende app-adresser og aktivert e-postkode. Bruk eigne databasegreiner
og auth-oppsett til testing; ikkje kople førehandsvisingar til produksjonsdata.

Ingen ekte e-postadresser, tilgangsnøklar eller databasepassord skal inn i Git.
