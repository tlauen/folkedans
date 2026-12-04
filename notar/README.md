# Manuelle noteavskrifter til Dansane

`songdansar.json` er kjelda for pianospelaren i tabellen under Dansane.
Ho inneheld grunnavskriftene til 25 songar frå *Norske folkedansar:
songdansar* (1985), med 29 avspelingar: to tonar til både Horpa og Ormen
Lange, og to dansemåtar til Kråkevisa og Per Spelmann.

Brukaren opplyser at Noregs Ungdomslag eig rettane til boka og at brukaren
har løyve til å bruke innhaldet. Dette er ikkje ein fri lisens til boka.
NB-bok-ID er `e9e39468a63b5e2ab61f1590c22353aa`. Kvar avskrift har eigne
sidereferansar. Den eksisterande tabellkjelda er `NF:S`.

Avskriftene er lagde inn manuelt frå NB-sidebileta og kontrollerte visuelt.
Dei første 24 avskriftene fekk òg kontroll av ein annan lesar. Oppdaga tone- og forteiknsfeil er retta. Berre Falkvord
er vurdert av brukaren ved lytting; dei andre er klargjorde for lytting,
utan at den visuelle kontrollen blir framstilt som ei musikalsk godkjenning.

## Dataformat og vedlikehald

- `songs` koplar tabellnamn/alias, kjeldekode og nøyaktig sidetal til ein song.
  Namnet åleine er ikkje nok: ei rad frå ei anna bok skal ikkje få denne
  melodien. `Nordlandsvise` har òg aliaset `Nordlandsvisa`, som tabellen brukar.
- `key_fifths` er obligatorisk i alle grunnavskrifter og følgjer dei faste
  forteikna i boka: negativt tal for b, positivt for kryss, og 0 når boka
  ikkje har faste forteikn. MusicXML får dette i `<key><fifths>…</fifths></key>`.
  Tonehøgda til kvar note blir framleis lagra eksplisitt; lause forteikn og
  naturlege tonar blir ikkje endra når tonearten blir oppgitt.
- `tracks` inneheld melodivariantar, taktartar, sidereferansar og avskrift.
  Ein tone er til dømes `["Bb4", 0.5]`: Bess i oktav 4, med lengd lik ein
  åttandedel. Lengder er i firedelsslag, uavhengig av taktart. `null` er pause.
- `ties` koplar saman to skrivne notar til éin halden tone. Indeksane er
  nullbaserte. Fraseringsbogar mellom ulike tonar er ikkje bindebogar.
- `slurs` brukar dei same nullbaserte endepunkta som `ties`, men er grafiske
  fraseringsbogar og slår ikkje saman tonar. `directions` tek vare på
  kjeldetekst ved ein note, som «noko seinare», utan oppdikta tempoendring.
- `play_order` er nullbasert rekkjefølgje ved repetisjonar. Bind deg ein
  blomekrans spelar begge dei repeterte delane to gonger.
- Obligatoriske opptaktar er med. Valfrie opptaktar i parentes blir òg spelte, før første takt.
  `optional_pickup` inneheld dei skrivne notane i opptakten. Fermatar og ritardando har ikkje fått oppdikta varigheit.
- `phrases` inneheld éin kontrollert tekstfrase per takt. `score_images`
  peikar til lokale notebilete. Desse er lagde inn for alle melodiane.
- `uncertainties` må vere tom før bygging. Eit uavklart lesepunkt skal løysast
  mot kjelda, ikkje skjulast ved å tvinge taktsummen til å stemme.
- `tempo` er slag per minutt med lengd `beat_unit` i firedelsslag. Til dømes
  er `tempo:80, beat_unit:1.5` punktert firedel = 80 i 6/8. Tempoet er ei
  avspelingsinnstilling der ikkje ei presis metronomangiving er gitt.

Køyr `python3 verktoy/bygg.py` etter endringar. `bygg_melodiar.py` lagar
`melodi/data/*.json`, `melodi/data/*.musicxml`, `skript/kjelder/melodiar.js` og spelarsidene under
`melodi/`. Desse skal ikkje redigerast direkte. Bygginga kontrollerer
bindebogar og avspelingsrekkjefølgje utan å fylle inn manglande notar.

Den statiske nettsida kan spele grunnfilene utan serverkode. Når redaksjonstenesta
er tilgjengeleg, blir godkjend melodiversjon og standardtempo henta derfrå.
Notefila blir henta først når spelaren
blir opna; pianoopptaka først ved avspeling. Pianoopptaka er Salamander
Grand Piano av Alexander Holm, CC BY 3.0, henta frå Tonejs/audio. Dei ligg
uendra under `melodi/piano/`, saman med opphavsteksten. Spelet tilpassar
tonehøgda og notelengda. Kvart stykke brukar same pianoklang som demoen.

Denne kjeldemappa og dei tidlegare `demo/`-mappene blir ikkje tekne med i
GitHub Pages-utgåva.

## Kontrollar

`npm test` og Python-testane dekkjer mellom anna kjeldekoplingar, avvising
av feil bindebogar, triolar og repetisjonar. `npm run test:melodi` prøver
alle 29 utgåvene i ein ekte nettlesar, med lokale filer og syntetiske
tabellrader. Han kontrollerer òg fokus, Escape/lukking, mobil, feil ved
henting, variantbyte, tempo/pause/stopp, gjentaking og tilgjenge med axe.

MusicXML er eksportert frå dei manuelle avskriftene, med opptakter,
bindebogar og repetisjonsteikn. Dette er ikkje den urørte automatiske
MusicXML-tolkinga frå den gamle demoen. `lyrics` knyter kontrollerte stavingar
til kvar skriven note. Bindestrek på slutten av ei staving tyder at ordet held
fram; `null` er ein note utan ei ny staving. Dette er lagt inn frå boknotane
for alle dei 29 melodivariantane, med første vers og omkvede. Teksten blir
med i MusicXML-nedlastinga og i den felles notevisinga.

Notemarkøren og lyden brukar same kontrollerte MusicXML-tidslinje. Enkle
repetisjonar blir utvida i lydtidslinja, medan notane blir viste éin gong
med repetisjonsteikn. Markøren brukar den avspelte tida og hoppar tilbake
i dei synlege notane saman med lyden. Opptakter og
ufullstendige avslutningstaktar blir ikkje fylte med ekstra pausar.
OpenSheetMusicDisplay 1.9.9 teiknar notane lokalt i nettlesaren. Biblioteket
ligg under `skript/vendor/` med MIT-lisensen. XML-lesaren er fast-xml-parser,
også med vedlagd MIT-lisens. Berre opning av spelaren lastar notebiblioteka.

Etter endringar i XML-lesaren, notevisinga eller spelaren: køyr `npm ci` i
både rotmappa og `redaksjon/`, og så `npm run build:notes` frå rotmappa.
Dette oppdaterer dei innsjeka nettlesarfilene og dei identiske filene for
prøvelytting i redaksjonspanelet. `python3 verktoy/bygg_melodiar.py` lagar òg
`redaksjon/data/melodiar.json` som grunnlag for den versjonerte importen.
Vanleg gjenbygging endrar ikkje redaksjonelt godkjende filer i databasen.

På localhost peikar spelaren til `http://127.0.0.1:3000/api/melodies/`; på
nettet brukar han den eksisterande redaksjonsappen. `window.DANSEMELODI_API`
kan setjast før spelarskriptet for eit eige testmiljø. Dersom tenesta ikkje
svarar, kan grunnfila framleis spelast. Ei tilbakemelding er først send når
tenaren har stadfesta lagring; ei utilgjengeleg teneste gir feilmelding.

## Valfri opptakt og linjeskift i boka

For dei dokumenterte valfrie opptaktene kan lyttaren velje «Spel note»
eller «Stille opptakt». Det stille valet lagar ein pause med same lengd,
og endrar verken innkomsten til første heile takt eller den lagra notefila.
Obligatoriske opptakter får ikkje dette valet. Dersom ei erstatningsfil har
fjerna opptakta eller bunde henne saman med neste takt, blir valet skjult.

Alle 29 grunnavskriftene har kontrollerte linjeskift og notebilete frå boka.
Utsnitta er dokumenterte med kjeldeadresse, biletstorleik og klipperamme
(venstre, topp, høgre, botn i pikslar) i `boknotar.json`.

`book_system_starts` i kjelda tel taktar frå 1, med fast opptakt som første
takt og valfri opptakt utanom. Falkvord har `[4, 8]`. Byggjaren omset til
normaliserte MusicXML-taktnummer i den synlege avskrifta.
Visingsmetadata blir lagra separat frå
melodiversjonen, slik at eit linjeskift ikkje opprettar ein ny melodi eller
flyttar røyster. Metadataa gjeld berre den kjende grunnavskrifta. Erstatningsfiler
kan ha eigne MusicXML-linjeskift (`print new-system` eller `new-page`); desse
blir bevarte i den trygge XML-lesaren. På smale skjermar kan teiknaren lage
ekstra linjebrot for å unngå indre rullefelt og uleseleg små notar.

Dvergemøy står i 6/4. Tempoet tel punkterte halvnotar (`beat_unit: 3`),
med to songslag per takt, slik det nummererte stegmønsteret i boknotane viser.
100 slag/min svarar til 300 firedelar/min, ikkje 100 firedelar/min.
Spelaren viser noteverdien tempoet gjeld for alle melodiane.

`repeat_sections` gir kontrollerte repetisjonsområde med `start`, `end` og
`times` (taktnummer frå 1). Byggjaren krev at desse gir nøyaktig same
rekkjefølgje som `play_order`. Bind deg ein blomekrans viser 16 taktar;
1–8 og 9–16 blir spelte to gonger kvar. MusicXML-nedlastinga har dei same
repetisjonsteikna. Opplasta filer med enkle repetisjonar får òg kompakt vising.


## Dei sju første songane i boka

Denne runden omfattar Jomfruva Ingebjør (72), Villemann og Magnill (77),
Horpa (82), Heimo og nykkjen (88), Gudmund og Signeliti (92),
Olav Liljekrans (96) og Margjit Hjukse (100). Villemann og Magnill og Horpa
var alt med; dei fem andre er nye avskrifter med første vers og omkvede,
faste forteikn og dokumenterte notebilete.

Tempoa i denne utvidinga er forslag til avspeling, ikkje metronomtal frå
boka. Visuell kontroll og tekniske testar er ikkje ei musikalsk godkjenning.
Skandering for dei seinare versa er ikkje lagd inn i denne utvidinga.
Påbyrja arbeid med dei neste songane ligg separat i `utkast/neste-songar/`.

## KI-opphav

`generation` på kvar grunnavskrift inneheld opphavleg genereringsdato og agent.
Dei første 24 avskriftene blei lagde inn 1. desember 2026, og dei fem seinare
songane 2. desember 2026. Skanderingsavskriftene blei laga 2. desember 2026.
Øktene dokumenterer Codex med modellen `gpt-6.1-sol`. Datoane kjem frå
arbeidsloggane, ikkje frå seinare innsjekking eller gjenbygging. Metadata blir
bevarte ved gjenbygging. Opplasta rettingar har eiga kreditering med dato og namn.
