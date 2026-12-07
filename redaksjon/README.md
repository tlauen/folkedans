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

### Lydtillegg og rask av-brytar

Menyen **Lydopptak** har ein administratorbrytar for all offentleg lydvising.
Brytaren blir lesen frå `/api/audio` ved sidelasting og kvart 30. sekund på opne
sider. Når lyd er av, eller tenesta ikkje kan stadfeste at lyd er på, blir
spelarar, lydkoplingar og reine lydsider skjulte. Ingen tekstoppskrifter blir
endra. API-svaret blir ikkje lagra i nettlesar-/CDN-cache; tenaren brukar ein
invaliderbar datacache for å unngå at vanleg lesing vekkjer databasen heile tida.
Det trengst inga GitHub-publisering eller full arkivbygging for å slå av lyd.

Originalopptaka ligg under `lydopptak/telemark/` i GitHub og blir spelte frå
GitHub si råfilteneste. Dei er ikkje del av Pages-utgåva. Av-brytaren slettar
ikkje filene og er ikkje tilgangskontroll for råfilene. Kjeldemanifestet
`data/lydopptak.json` bevarer originaladresse, songar, stad, TSB, filstorleik,
nedlastingsdato og SHA-256. `python3 verktoy/hent_telemark_lyd.py` kontrollerer
og kompletterer nedlastinga utan å overskrive lagra originalar.

Dei første koplingane gjengir TSB-klassifiseringa frå kjeldearkivet. Dei står
som **TSB frå kjelda**, og er ikkje merkte fagleg vurderte. Redaktørar med
publiseringsrett for kjelder kan skjule opptak og avgrense til balladeside
eller ei dokumentert tekstoppskrift. Lagring skjer direkte, blir loggført og
har versjonskontroll. Global på/av krev administrator. Import og seinare
migreringar overskriv aldri vurderingar. Signelita D294 er ei lydside; ho
blir berre lagt til søk og register medan lyd er på, og tel ikkje som ei
ny tekstoppskrift. Utan JavaScript er det opphavlege tekstarkivet tilgjengeleg.

### Melodiar, tilbakemeldingar og MusicXML

Menyen **Melodiar** viser dei 24 melodivariantane frå Songdansar. Publikum kan
melde at ei avspeling verkar rett eller feil, og føreslå tempoet dei lyttar til.
Feilmelding krev ein kommentar. Meldinga blir knytt til kontrollsummen og ID-en
til den konkrete melodiversjonen og posisjonen i firedelsslag. Nytt forsøk etter
nettverksfeil brukar same innsendings-ID og lagar ikkje duplikat. Tenaren har ei
grense på tolv innsendingar per time per avsendar. Dette er faglege
publikumstilbakemeldingar, ikkje ei autentisert avstemming med éi røyst per person.
Kontaktopplysningar blir ikkje etterspurde. Avsendaradressa blir berre brukt som
ein salta hash for den kortvarige innsendingsteljaren, og blir ikkje lagra i saka.

Redaktørar med godkjenningsrett på folkedans.net kan velje standardtempo, laste opp ei
retta fil, prøvelytte og godkjenne. Ei opplasting blir lagra som utkast og endrar
ikkje gjeldande melodi. Lyd, notar, markør og nedlasting brukar den godkjende
MusicXML-fila. Kvar versjon og kvar avgjerd blir bevart; redaktøren kan gå tilbake
til ei tidlegare godkjend fil. Gamle tilbakemeldingar flyttar ikkje til den nye
versjonen. Samtidige endringar og utkast baserte på eit forelda grunnlag blir
stoppa med beskjed om å laste sida på nytt.

Berre ukomprimert `.musicxml` eller `.xml` på høgst 500 kB blir godteken.
Lesaren støttar éi melodistemme, pausar, bindebogar, punkteringar, triolar,
taktartsskifte, vanlege toneartar, tekststavingar og enkle repetisjonar.
Akkordar, fleire stemmer/system, forsiringstonar, transponerande instrument,
D.C./D.S., nøsta repetisjonar og ulike repetisjonsavslutningar blir avviste med
forklaring. Slike forløp må skrivast ut som éi samanhengande melodistemme først.
Programmet legg ikkje til notar for å fylle ein takt. Standardtempo blir valt i
panelet; tempo- og layoutinstruksjonar i opplastingsfila blir ikkje brukte.
Ukjent markup, lenkjer og eksterne ressursar blir fjerna før notevising.

`GET /api/melodies/:id` opplyser om gjeldande fil og tempo. Filer ligg på ei
uforanderleg versjonsadresse under `/api/melodies/:id/versions/:revision`.
Berre godkjende filer er offentlege. `POST /api/melodies/feedback` tek imot
validerte, versjonsbundne tilbakemeldingar. API-et tillèt lesing og anonyme
innsendingar frå den statiske nettsida, utan innloggingsinformasjonskapslar.
Godkjenning og tempoendring invaliderer tenarcachen. Ein spelar som er open,
brukar ferdig den lasta versjonen; neste opning hentar gjeldande versjon.

Før utrulling må det eksisterande migreringsskriptet køyrast mot rett miljø:
`node --env-file=.env.local --experimental-strip-types scripts/migrate.ts`
frå `redaksjon/`. Det importerer grunnfilene utan å overskrive redaksjonelle val.
Ingen produksjonsmigrering blir utført av bygging eller vanleg appstart.
`npm test` prøver heile melodiflyten i ein isolert PostgreSQL-motor (PGlite),
også utan leverandørnøklar. Dei eksisterande leverandørtestane krev framleis
sitt eigne testdatabaseoppsett.

Røystetala er synlege ved tempoveljaren i både popup og eiga avspelingsside.
`GET /api/melodies/:id/summary?revision=…` gir berre tal på tommel opp/ned
og tempoa med flest forslag, med røystetal. Kommentarar, innsendings-ID-ar og
redaksjonsnotat blir ikkje eksporterte. Tala gjeld den avspelte versjonen og
omfattar alle tilbakemeldingar utan status «avvist». Ved delt førsteplass
blir alle dei mest føreslåtte tempoa viste. Innsending og redaksjonell
vurdering invaliderer cachen; innsending oppdaterer tala i den opne spelaren.
Tala tel innsende røyster, ikkje verifiserte unike personar.
Ei utilgjengeleg teneste blir aldri vist som null røyster.

### Tilbakemeldingar om skandering

Heile-song-spelaren brukar same mottak som melodispelaren. Skanderingsmeldingar
blir viste i ei eiga liste under Melodiar → songen, og kan følgjast opp med
same fagrettar som melodimeldingar. Dei tel ikkje med i røystetal eller
tempoforslag for førsteversnotane.

`redaksjon/data/skandering.json` blir bygd frå dei kontrollerte avskriftene og
beheld tidlegare versjonsidentitetar. Mottaket kontrollerer song, vers,
avspelingsstad og versjon før lagring. Lokale nettlesartestar sender berre
syntetiske meldingar til eit simulert mottak; live-testar sender ingenting.

Før denne apputgåva blir teken i bruk, køyr den additive migreringa
`data/migrations/20261204-skandering.sql` på den eksisterande databasen. Ho legg
til eitt valfritt JSON-felt på `melody_feedback`. Full `npm run migrate` tek
òg med utvidinga. Ingen eksisterande meldingar, notar eller tempo blir endra.

### To redaksjonar og eigen profil

`editors.sites` gir eksplisitt tilgang til `folkedans` og/eller `balladearkivet`.
Fagområda person/kjelde/stad gjeld berre Balladearkivet. `can_publish` gjeld
arkivet; `can_publish_folkedans` gjeld notar, tempo og oppfølging av
melodi-/skanderingsmeldingar. Sidevising og lagringshandlingar kontrollerer
tilgangen uavhengig av menyen. Ein administrator må ha begge tilgangane for
å administrere redaktørar.

Migreringa `data/migrations/20261204-redaksjon-tilgang-profil.sql` bevarer
tilgangen til begge redaksjonane for eksisterande kontoar. Nye kontoar får
tilgangane som administrator vel. Ho endrar ingen eksisterande namn eller
e-postadresser. Køyr migreringa før denne apputgåva blir publisert.

Min profil endrar berre den innlogga redaktøren sitt namn. Ved e-postbyte
blir ein tilfeldig, tidsavgrensa token lagra som hash og sett i ei HttpOnly-
kake. Berre ein innlogga eigar kan starte bytet. Neons eksisterande OTP-flyt
stadfestar den nye adressa; ein fersk, stadfesta innloggingssesjon og tokenet
må stemme før `editors.email` blir endra. Redaktør-ID, roller, rettar og
historikk blir bevarte. Den gamle adressa gir straks ikkje lenger tilgang.
Dette flyttar appens redaktørtilgang, og skriv ikkje direkte i Neon Auth-
tabellane. Gamle Auth-kontoar får ingen redaktørtilgang berre ved å eksistere.

Administratoradressa i `ADMIN_EMAIL` blir berre brukt til oppstart dersom
det ikkje finst ein administrator. Ho blir ikkje oppretta på nytt etter at
ein administrator har endra si eiga adresse.

`npm test` prøver tilgangar, direkte side-/handlingskall og profilbyte med
syntetiske data. `tests/profile-browser.cjs` køyrer heile nettlesarflyten mot
ein lokal app med testkontoar og simulert OTP-teneste; ho kan aldri peike
direkte på ein offentleg app. Ingen av desse testane sender ekte e-post.

Framlegg for folkedans.net ligg på `/folkedans/framlegg`: alle nye
melodi-, tempo- og skanderingstilbakemeldingar, også til eldre versjonar.
Lista viser 50 om gongen, med dei eldste først, og støttar handsaming direkte.
`/folkedans/historikk` viser note-, tempo- og vurderingshendingar.
`/historikk` er avgrensa til Balladearkivet sine saker og lydendringar.
Profil- og felles tilgangsendringar blir ikkje viste på desse historikksidene.
Begge redaksjonane har eigne menylenkjer og tilgangssjekkar før data blir lesne.
`tests/melody-queue-browser.cjs` prøver handsaming, historikk, mobil og
redaksjonsskiljet mot ein lokal app med isolert database og fiktive brukarar.

## Lister, Google-overgang og nye melodiar

«Lister» under folkedans.net er den nye redigeringsflata. Kvar rad har ein fast
ID, slik at namn og sidetal kan rettast utan å miste melodikoplingar. Redaktørar
sender framlegg; godkjennarar vurderer dei under «Framlegg». «Historikk» viser
avgjerdene og endra felt. Ei ny rad må godkjennast før ei notefil kan knytast til henne.

Google blir lesen éin veg, periodisk og med «Hent frå Google». Ingen rettingar frå
panelet blir skrivne tilbake til reknearket. Uendra og handsama Google-bidrag blir
ikkje nye framlegg ved kvar innlesing. Feltkonfliktar stoppar godkjenning. Når Google
manglar faste rad-ID-ar, kan endring av namn/bok/sidetal krevje manuell kopling:
vel den eksisterande rada i Google-framlegget og grunngi samanslåinga. Eit framlegg
om at den gamle rada er sletta kan då avvisast. Kopier/duplikat blir ikkje slått
saman automatisk. Innlesing kan slåast av per liste utan å fjerne publiserte data.

«Legg til melodi» tek imot MusicXML til ei godkjend rad, eller som ein ny variant
av ei eksisterande melodigruppe. Registrer bidragsytar, kjelde, notesidetal,
bruksløyve, tempo og slageining. Vel menneskeleg eller KI-generert opphav;
KI-opphav får eiga dato og agent. Utkast kan prøvelyttast av folkedans-redaktørar,
men blir ikkje offentlege før godkjenning. Standardinstrument kan vere piano
eller fele, og lyttaren kan byte instrument i spelaren.

`publiser-folkedans.yml` les Google kvart kvarter, hentar berre godkjende data frå
`/api/folkedans/snapshot`, lagrar eit versjonert uttrekk og byggjer lister/notefiler
på GitHub Pages. Den nye jobben har eigne OIDC-fullmakter, skilde frå arkivjobben.
Han deler Pages-lås med dei andre publiseringsjobbane. «Lister» viser om noko ventar
på publisering og når siste utgåve vart stadfesta. Ved feil held siste publiserte
utgåve fram med å fungere. Jobben kan køyrast manuelt i GitHub Actions.

`data/lister.json` er det bevarte grunnuttrekket (850 rader, seks lister).
Migreringa og `seedDances` legg til manglande data utan å endre redaksjonelle val.
`data/publisert-folkedans.json` er siste offentlege uttrekk. `bygg_folkedans.py`
byggjer CSV under `skript/kjelder/lister/`, melodikoplingar og nye notesider.
`bygg.py` tek med dette steget og kontrollerer utdata isolert.

Fandango frå Austlandet, *Norske folkedansar: turdansar* (1991), trykt side 205,
er pilot med éin samanhengande melodi. Siste notelinje skiftar til 3/4 og
firedel = 168, innanfor boka sitt område 162–180. Første avsnitt
brukar firedel = 100 (boka 92–108). Forsiringane blir viste som forsiringar og får
kort avspelingslengd frå hovudtonen. Første-/andreendingar blir bevarte i notane
og utvida i lydtidslinja. Det er ei visuell KI-avskrift, ikkje ei musikalsk
brukargodkjenning ved gjennomlytting. Bokas fem notelinjer og originalbiletet
er med for jamføring. `verktoy/lag_fandango.py` lagar pilotkjelda.
Den samla melodien har ID `fandango-austlandet`; dei to gamle ID-ane er
merkte med `superseded_by`. Dei er framleis tilgjengelege med historikk og
tilbakemeldingar, men blir ikkje tekne med i det offentlege melodiuttrekket.
`consolidateFandango` utfører den repeterbare samlinga.
Feleprøvene er VSCO 2 CE Solo Violin (CC0); kjelde, versjon og tilpassingar ligg i
`melodi/fele/OPPHAV.txt` og full lisens er vedlagd.

Prøver: `npm test` i redaksjon dekkjer faktisk SQL og roller i PGlite.
`tests/dance-browser.cjs` prøver heile flyten mot lokal app med fiktive brukarar
og isolert database. Offentleg notespelar blir prøvd med `npm run test:melodi`.

Listevisinga har direkte celleredigering, Tab/Shift+Tab og Enter/Shift+Enter,
innliming av celleområde frå Excel/Sheets, og nye rader i tabellen. Endringar blir
samla i nettlesaren til «Send endringar til vurdering» blir brukt. Feil blir viste
per rad, og vellukka innsendingar blir ikkje dupliserte ved nytt forsøk med same
innsendingsnøkkel. Ufullførte rettingar blir bevarte mellom tabellsider, og
nettlesaren varslar før ein forlèt sida med usende rettingar. Dette er ikkje
autolagring: eit krasj eller stadfesta navigering kan miste usende endringar.

### Sideinnhald og tilbakemeldingar

Begge redaksjonane har **Sideinnhald og tilbakemeldingar**. Finn ei side, opne eit
felt og rediger direkte. Kjeldelenkjer har eigne URL-felt. Songar frå `tekst.md`
har eit tekstfelt med same vers- og omkvedsyntaks som kjeldefila. Skandering har
felt for stavingar, rytmeteikn, tidsplassering og lydnotar per vers. Melodi,
MusicXML og standardtempo blir framleis handsama under **Melodiar og skandering**.

Utkast er private. Publisering krev publiseringsrett i den aktuelle redaksjonen;
vanleg arkivinnhald krev full fagtilgang. Versjonskontroll stoppar overskriving av
samtidige endringar. Historikken bevarer tidlegare tekst og grunngjeving.
Publisert tekst blir vist som eit redaksjonelt tillegg over den statiske sida,
med tilgang til opphavleg tekst. Originalarkivet og kjeldebileta blir ikkje endra.
Dersom innhaldstenesta er nede, er den innsjeka teksten framleis tilgjengeleg.
Publiserte rettingar er normalt synlege ved ny sidelasting innan eitt minutt.

Den faste knappen **Gi tilbakemelding** opnar kommentar og elementval på den
same sida. Elementlista fungerer òg med tastatur. Utan JavaScript opnar lenkja
eit skjema i redaksjonsappen. Meldinga bevarer side, kjeldeidentitet, tekstutdrag
og relevant melodi-/skanderingsversjon. Kontaktdata er valfrie og private;
kreditering krev namn og uttrykkeleg samtykke. Innsendingar har idempotensnøkkel
og ei grense på tolv per time. Ingen tilbakemelding publiserer ei retting automatisk.

`verktoy/sideinnhald.py` byggjer den komprimerte innhaldskatalogen frå dei
ferdigbygde sidene. Det er ein del av `verktoy/bygg.py`. `verktoy/lag_pages.py`
bruker nøyaktig dei same feltgrensene ved pakking av offentlege sider. Endra
kjeldefelt får ny identitet, så ei eldre retting ikkje blir lagd på eit anna felt.
API-a `/api/content`, `/api/lyrics` og `/api/scansion` eksporterer berre
publiserte rettingar. `/api/site-feedback` tek imot private tilbakemeldingar.

Migreringa `data/migrations/20261206-sideinnhald.sql` er additiv og inngår òg i
`data/schema.sql`. Ho opprettar innhaldsrettingar, historikk og tilbakemeldingar
utan å endre melodiar, register eller eksisterande vurderingar.

### Kjeldekoplingar til manuskript

**Balladearkivet → Kjeldekoplingar** viser framlegg til koplingar frå oppskrifter
til SAMLA og Digitalarkivet. Søk etter tittel, BIN, TSB, songar, innsamlar eller
signatur. «Alle med kopling» viser gjennomgangslista. «Utan kopling» og «Alle
oppskrifter» gjer det mogleg å leggje til lenkjer som redaktøren finn sjølv.
Kvar oppskrift kan ha fleire lenkjer, også til både original og reinskrift.

Framlegga i `data/kjeldekoplingar.json` er samanlikna etter eksakt manuskriptsignatur
og, der katalogen gir eitt eintydig treff, sidetal. Det er ikkje ein kontroll av
tekstidentitet. Lenka kan vise til ei bestemt biletside eller til heile
manuskriptet; dette er synleg både i panelet og på den offentlege sida.

Redaktørar med fagtilgang til kjelder kan leggje inn og rette framlegg. Berre
redaktørar med publiseringsrett for kjelder kan godkjenne, avvise eller endre ei
godkjend kopling. Status «Til gjennomgang» og «Godkjent» blir eksportert til oppskriftssidene via
`GET /api/source-links?bin=0633&v=2`, med tydeleg skilje mellom dei. Endringar kjem ved neste sidelasting. Utan
JavaScript står den historiske kjeldetilvisinga og merknadene framleis i HTML.
Eit API-brot endrar ikkje sjølve kjeldeteksten. Endringshistorikken bevarer før-
og ettertilstand. Samtidige rettingar blir stoppa med versjonskontroll.

Før denne apputgåva blir publisert, køyr den avgrensa, additive migreringa mot
ei direkte databasekopling til rett miljø frå `redaksjon/`:

```sh
node --env-file=.env.local --experimental-strip-types scripts/migrate-source-links.ts
```

Kontroller at miljøfila gjeld det tilsikta miljøet. Migreringa legg til den nye
tabellen og grunnkoplingane med `ON CONFLICT DO NOTHING`; eksisterande vurderingar
og rettingar blir aldri overskrivne. Full `npm run migrate` tek òg med dette.

Innhentinga kan køyrast frå repo-rota med
`python3 verktoy/finn_kjeldekoplingar.py --fetch`. Mellomlagra katalogsvar ligg som
standard i `/tmp/ballade-kjelder-cache`, og framdrifta blir skriven til terminalen.
Etter eit avbrot kan same kommando køyrast igjen; lagra svar blir brukte på nytt.
Køyr utan `--fetch` for å samanlikne berre dei mellomlagra svara. Nye grunnkoplingar
må importerast med migreringsskriptet. Katalogavvik står i JSON-fila og blir ikkje
gjorde om til gjetta lenkjer.

Berge-koplingane krev både rett protokollnummer og **serie F: Rikard Berges
notatbøker**. Registerbøkene i serie H har overlappande nummer og skal ikkje
brukast som manuskripttreff. Den avgrensa importrettinga i
`data/migrations/20261207-source-link-series-repairs.json` rettar 70 tidlege
framlegg berre dersom dei framleis har opphavleg ID, lenkje, status og versjon 1.
Redaksjonelt lagra eller godkjende koplingar blir bevarte. Kvar automatisk retting
blir loggført med før- og ettertilstand i oppskrifta sin endringshistorikk.

### Offentlege kjeldekoplingar og lesarrøyster

Koplingar med status «Til gjennomgang» er no offentlege med merket **Ikkje sjekka
av eit menneske**. Godkjende koplingar er merkte **Sjekka av redaksjonen**.
Avviste koplingar er skjulte. Publikum kan røyste ja eller nei utan innlogging;
røystetala er synlege, men gir aldri automatisk fagleg godkjenning.

Den nye klienten brukar `/api/source-links?bin=0633&v=2`. Utan `v=2` får eldre
klientar framleis berre godkjende lenkjer, sidan dei ikkje kan vise merkinga.
`POST /api/source-links/vote` tek imot ID, lenkjerevisjon, eit tilfeldig
nettlesar-ID og ja/nei. Same røyst kan sendast om att utan å bli talt fleire gonger.
Ein lesar kan endre røysta. Dette er nettlesarrøyster, ikkje stadfesta unike personar;
ny nettlesar eller sletta nettlesarlagring kan gi ei ny røyst.

Ved retting av URL eller sidetype får koplinga ein ny revisjon med eigne røystetal.
Gamle røyster blir bevarte på den gamle revisjonen. Endra merknad eller fagstatus
nullstiller ikkje røystene. Ein forelda innsending blir avvist med forklaring.
Den anonyme nettlesar-ID-en blir lagra som ein separat, salta hash per lenkje og
revisjon. Rå IP-adresser blir ikkje lagra i røystene; kortvarig innsendingsteljar
brukar ein dagsavgrensa hash. Maks 240 endringar i timen per avsendarnøkkel.

Køyr `scripts/migrate-source-links.ts` før apputgåva blir publisert. Ho tek med
`data/migrations/20261207-source-votes.sql` utan å endre eksisterande vurderingar.
