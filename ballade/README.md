# Balladearkivet på folkedans.net

Balladearkivet er ei modernisert vising av det historiske **Balladearkivet 1997** frå Balladeprosjektet i Dokumentasjonsprosjektet ved Universitetet i Oslo. Her finn ein balladeoppskrifter, fotnotar og kjeldeopplysningar, med nye søkje- og lesefunksjonar.

Denne README-en skildrar datagrunnlaget og løysinga i arbeidskopien i dette repoet. Ho er ei rettleiing for lesarar og framtidige vedlikehaldarar. Publisering av endringar er eit eige steg.

## Kvar materialet kjem frå

Den opphavlege nett-tenesta låg på `www.dokpro.uio.no/ballader/`. Grunnlaget for denne utgåva er den tilsendte ZIP-kopien `balladearkivet.zip`, pakka ut i `balladearkiv/balladearkivet/`.

[Om-sida til folkedans.net](../om/index.html) gjengir bakgrunnen frå ein e-post frå Christian-Emil: den gamle tenesta vart teken ned i samband med pensjoneringa hans og omlegging av drifta av Dokpro-materialet. Han tilbaud ein ZIP-kopi av balladesamlinga. Opplysninga om at materialet òg vart sendt til Samla i Bergen, kjem frå den same e-posten.

Den [historiske prosjektskildringa](register/om_ballpro/balpro/index.html), oppdatert 9. mars 2000, oppgir desse ansvarlege for det opphavlege prosjektet:

- Fagleg ansvar: Birgit Hertzberg Johnsen, Institutt for kulturstudier ved UiO, og Velle Espeland, Norsk visearkiv.
- IT-dokumentasjon: Christian-Emil Ore.

Dette er historisk kreditering. Den nye visinga på folkedans.net er utvikla av Torbjørn Bergwitz Lauen i samarbeid med ChatGPT. Kjeldetilvisingar til samlarar, songarar, manuskript og utgjevingar følgjer kvar oppskrift.

I arbeidet med den nye visinga har me òg sett til [Banjohans sitt Ballade-repo på GitHub](https://github.com/banjohans/Ballade). Takk til Banjohans for arbeidet med å gjere Balladearkivet tilgjengeleg og for inspirasjonen til vår eiga løysing.

Før ZIP-kopien vart teken i bruk, vart det arbeidd med å hente materiale frå Internet Archive/Wayback. Desse nedlastingane og hjelpeverktøya er bevarte i `balladearkiv/` som prosjekthistorikk. Dagens bygging brukar den tilsendte kopien. Ho hentar ikkje inn manglande filer frå Wayback eller andre nett-tenester.

## Kva kjelda inneheld

Den tilsendte mappa har **9 091 filer**, av dei **9 081 HTML-filer**, sju JPEG-bilete, to GIF-bilete og éi fil utan filending.

Balladematerialet omfattar:

- **3 714 oppskrifter**, kvar med ein tilhøyrande `_fnote.html`-fil.
- **239 TSB-kodar** i filnamna til oppskriftene, inkludert `d061b`.
- Opphavlege alfabetiske, tematiske og typologiske register.
- Historisk prosjektinformasjon og ein illustrert artikkel om norske balladar.

Ei tekstfil og den tilhøyrande notefila er to filer for den same oppskrifta. Dei blir ikkje talde som to oppskrifter. Den moderne visinga brukar `_fnote.html`-utgåva, som inneheld teksten og dei utfyllande opplysningane på same side.

**BIN** er den historiske identifikatoren til ei oppskrift. Leiande nullar blir bevarte. **TSB** viser balladetypen i *The Types of the Scandinavian Medieval Ballad*. Fleire oppskrifter kan ha same TSB-kode. Ei titteloppføring i eit register er heller ikkje nødvendigvis ein eigen balladetype.

Den tilsendte ZIP-fila har SHA-256:

```text
f923103c26be11e61b12f99ba13a078af6d89fee162e48a4068fd02e627dc7e9
```

Kontroller fila frå repo-rota med:

```sh
shasum -a 256 balladearkiv/balladearkivet.zip
```

TSB-katalogen som kan lastast ned frå framsida, er ein separat PDF som er lagd til i prosjektet. Nettkopien er `ballade/tsb-katalog.pdf`. Den større originalfila, `ballade/Jonsson_Bengt_R-The_Types_of_the_Scandinavian_Medieval_Ballad.pdf`, er bevart lokalt, ignorert av Git og halden utanfor bygginga.

## Tre lag: kjelde, historisk kopi og moderne vising

Alle stiane nedanfor er rekna frå repo-rota.

1. **Urørt kjelde:** `balladearkiv/balladearkivet.zip` og `balladearkiv/balladearkivet/`. Byggjeskripta skriv ikkje til desse filene.
2. **Historisk nettkopi:** `ballade/arkiv/`. Denne blir generert frå kjelda og bevarer den eldre visinga. HTML blir dekoda som UTF-8 der det er mogleg, elles som Windows-1252, og skriven som UTF-8. Interne Dokpro-lenkjer blir gjorde relative, og to feilforma logo-lenkjer blir reparerte. Denne kopien er dermed ikkje byte-identisk med kjelda.
3. **Moderne vising:** dei andre sidene under `ballade/`, med felles navigasjon, lesbare adresser, søk og nye register. Søkjeindeksar og samordna metadata er avleidde data.

Endringar skal gjerast i sidemalen, stilane, skripta eller dei dokumenterte tilleggsa. Dei ferdigbygde oppskrifts- og registersidene blir skrivne på nytt ved bygging.

## Kva som er modernisert

### Navigasjon og lesing

Kvar oppskrift har ei ferdig HTML-side med overskrift, brødsmular og lenkjer til relevante register. Teksten og merknadene kan lesast utan JavaScript. Den historiske utgåva er tilgjengeleg frå oppskriftssida.

Dei moderne adressene brukar **oppskrift**, til dømes:

```text
/ballade/agnete_og_havmannen/oppskrift1/
```

Nummeret følgjer nummereringa i den historiske oppskriftslista. BIN er identifikatoren til sjølve oppskrifta. Dei tidlegare `/variant1/`-adressene har vidaresending til rett oppskrift. Med JavaScript blir søkjeparametrar og noteanker førte vidare; utan JavaScript går vidaresendinga til den nye oppskriftssida. Eldre `?side=<arkivsti>`-lenkjer blir løyste gjennom URL-kartet.

I grensesnittet tyder «oppskrift» ei konkret nedskriving. «Variant» kan framleis stå i historisk kjeldetekst og i omtale av ulike tekstformer. Historiske filnamn og nokre interne feltnamn brukar òg dette ordet.

På oppskriftssidene kan ein både føreslå endringar i person-, kjelde- og stadopplysningar og melde frå om feil på balladetittel eller TSB-nummer. Begge går gjennom det same bidragsskjemaet og blir synlege i den eksisterande køa «Framlegg til vurdering». Ei tilbakemelding endrar ikkje arkivet automatisk.

Lesefunksjonane omfattar:

- Samanlikning av to oppskrifter. Førstevalet er neste nummererte oppskrift med same TSB-kode; etter den siste kjem den første. Dersom det berre finst éi oppskrift, blir dette opplyst utan å velje ein annan ballade. Lista utan søkjeord viser alle oppskriftene av same ballade i nummerrekkjefølgje. Ein kan søkje etter tittel, TSB eller BIN på begge sider. På mobil blir oppskriftene viste i faner.
- Fullskjermlesing, med Escape for å lukke og fokus tilbake til opningsknappen.
- Utskrift eller lagring som PDF, med merknader og kjeldereferanse.
- Kopiering av kjeldereferanse med tittel, BIN, TSB, signatur der han finst, og sideadresse. Dersom utklippstavla ikkje er tilgjengeleg, blir referansen vist for manuell kopiering.

### Søk og filter

Søket går gjennom alle oppskriftene med tilhøyrande merknader. Ein kan søkje i alt, berre titlar/identifikatorar, tekst/merknader eller merkt omkvede.

Alle søkjeorda må finnast i det valde søkjeområdet i same oppskrift; dei treng ikkje stå rett etter kvarandre. Søkjeforma jamstiller store og små bokstavar, diakritikk, `æ/ae` og `ø/o`. Dette endrar ikkje skrivemåten i teksten som blir vist. TSB- og BIN-søk toler mellom anna `A 004`, `TSB: A 004` og `BIN 0001`.

Omkvedesøket omfattar berre tekst som er merkt med `REFRENG` eller den historiske feilskrivinga `REFENG`. Umerkte omkvede kan finnast gjennom vanleg tekstsøk.

Søket kan kombinerast med balladegruppe, fylke eller område, oppskrivar og tidsperiode. Berre eintydige årstal og uttrykkjelege tiår blir plasserte på hundreår. Andre dateringar ligg under «Uavklart datering»; den opphavlege dateringa blir framleis vist.

Treffa får tekstutdrag og søkjeordmarkering. Dei blir viste med 25 oppskrifter per side. Søk, filter og sidetal ligg i nettadressa, og ei lenkje frå oppskrifta fører tilbake til same søk. Samanlikning har òg ei delbar adresse, til dømes `?samanlikn=0001,0002`.

### Register og dokumenterte tillegg

Dei moderne inngangane omfattar alfabetisk register, TSB, tema, hovudgrupper, geografi, oppskrivarar, songarar og kjeldetilvisingar.

Stadregisteret byggjer på `STAD` i kjelda. Det samordnar teiknsetjing og utvalde stavemåtar, og brukar uttrykkjeleg oppgitt fylke eller område. Usikre, samansette og ukjende stadopplysningar har eigne grupper. Den opphavlege stadteksten blir vist ved kvar oppskrift.

Personregistra følgjer kjeldenamna. Berre dokumenterte alias blir samla. `S. Bugge` og `S.Bugge` er kopla til `Sophus Bugge` med grunnlag i ei oppskrift som har fullt namn i `SAMLAR` og forkorting i kjeldesignaturen. Grunnlaget er lenkja frå personoppføringa. Usikre og samansette namn står kvar for seg.

Kjelderegisteret brukar den første merkte signaturen i dei utfyllande opplysningane. Arkivforkortingar, utvalde delsamlingar og boktitlar blir grupperte, medan full signatur følgjer oppskrifta. Registeret dekkjer ikkje alle litteraturtilvisingar i friteksten.

Seks balladar som mangla i hovudregistra, er tekne inn gjennom `verktoy/ballade_tillegg.json`: Dalby-Bjørn (A023), Mindre-Alv i Øresund (C013), Rosengård og Venelita (D046), Kongen og gullsmeddotteri (D414), Sivard Snarensvend (E049) og Holger Danske og Burmann (E133). Oppskriftene og listene fanst frå før i kjelda. Tillegget gir dei inngangar i moderne register og søk, og titlar i den moderne visinga.

### HTML og tilgjengelegheit

Den moderne visinga tek bort eldre font- og layoutattributt, skript og skjema. Interne lenkjer blir omskrivne til dei moderne sidene. Lenkjer til støttefiler som manglar i kopien, blir merkte som utilgjengelege.

Grensesnittet har `lang="nn"`, hopp-lenkje til hovudinnhaldet, synleg tastaturfokus, namngjeven fullskjermdialog, sterkare feltkantar og støtte for `prefers-reduced-motion`.

Versetabellar blir merkte som presentasjon, slik at dei ikkje blir tolka som datatabellar. Dei 1 402 oppskriftslistene og 177 trekolonneregistra får kolonne- og radoverskrifter og tabelltittel. Feilnestla registerrader og tabellar blir tekne vare på og omforma utan å endre ordlyden. Breie register kan rullast med tastatur.

Eksisterande språkmerking i kjelda blir bevart. Historiske tekstar utan språkmetadata får `lang=""` i kjeldedelen, slik at dei ikkje automatisk arvar nynorsk språkmerking. Dette er ikkje ei språkfagleg klassifisering av alle oppskriftene. Illustrasjonane i den engelske artikkelen har nye, kontrollerte tekstalternativ; notebileta har korte skildringar, ikkje full musikktranskripsjon.

Automatiske tilgjengekontrollar og tastaturtestar er lagde til. Full manuell skjermlesar- og nettlesartesting står att før ein kan stadfeste samsvar med WCAG 2.2 AA.

## Korleis løysinga fungerer

Nettstaden er statisk og blir publisert med GitHub Pages. Han krev ingen applikasjonsserver eller database. Bygginga skjer lokalt eller i kontrollane på GitHub; søk, filter og samanlikning køyrer i nettlesaren.

Vanleg lesing lastar ikkje søkjeindeksen. `sok-oppskrifter.json` blir henta ved søk, opning av filter eller samanlikning, og blir brukt vidare i den same sida. Samanlikninga hentar dei to valde HTML-sidene. Nettlesaren hentar URL-kartet berre når ei eldre `?side=`-lenkje skal løysast.

Dei viktigaste filene er:

- `ballade/index.html`: framside og felles sidemal for dei moderne arkivsidene.
- `ballade/ballade.css` og `ballade/ballade.js`: arkivspesifikk utsjånad og lesefunksjonar.
- `delar/topp.html`, `delar/kolofon.html`, `stilar/hovud.css` og `skript/inkluder.js`: felles nettstaddelar.
- `balladearkiv/bygg_lokalt.py`: lagar den historiske nettkopien og kontrollerer fil-lenkjene.
- `balladearkiv/lag_sok.py`: les tittelregister og knyter oppskriftene til registeroppføringar.
- `verktoy/bygg_ballade_urlar.py`: byggjer moderne sider, adresser og vidaresendingar.
- `verktoy/bygg_geografi.py` og `verktoy/geografi.py`: byggjer og grupperer geografiregisteret.
- `verktoy/bygg_personregister.py` og `verktoy/personregister.py`: byggjer person- og kjelderegister, med dokumenterte namnekoplingar.
- `verktoy/bygg_balladesok.py`: byggjer fulltekstindeksen og dei avleidde tidsfiltera.
- `verktoy/arkiv_tilgjenge.py`: handsamar språk, tabellsemantikk og tekstalternativ i den moderne visinga.
- `verktoy/bygg_felles.py`: legg inn felles navigasjon og versjonerte felles ressursar.
- `verktoy/bygg.py`: køyrer heile bygginga isolert og oppdaterer berre kontrollerte utdata.

Genererte data og kontrolloversyn under `ballade/`:

- `sok.json`: tittel- og foreldrerelasjonar for byggjeskripta.
- `sok-titlar.json`: ein mindre tittelindeks; det noverande tekstsøket brukar `sok-oppskrifter.json`.
- `sok-oppskrifter.json`: søkbar tekst, identifikatorar, metadata og moderne adresser.
- `urlar.json`: kopling frå historisk filsti til moderne adresse.
- `genererte-sider.json`: sider, vidaresendingar og uttrykkjeleg utgåtte adresser.
- `geografi/oversyn.json` og `personregister.json`: registeroversyn og teljingar.
- `tilgjenge-oversyn.json`: dekning av gjennomgangen av dei 5 368 importerte sidene, med språkopplysningar og tabellklassifisering.

`balladearkiv/lokal-kontroll.json` gjeld lenkjer i den historiske kopien. Der er det registrert ti lenkjer til manglande støttefiler. Kontrollen gjeld filadresser, ikkje alle interne bokmerke eller funksjonane i dei gamle søkjeskripta.

## Byggje og prøve lokalt

Du treng Python 3 og Node.js med npm. Python-avhengigheitene er oppførte i `requirements.txt`, og npm-avhengigheitene er låste i `package-lock.json`.

Køyr kommandoane frå **repo-rota**, ikkje frå `ballade/`.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci --ignore-scripts --no-audit --no-fund
python verktoy/bygg.py
```

Bygginga kopierer prosjektet til ei mellombels mappe og køyrer alle byggjestega og lenkjekontrollen der. Fyrst når dei har gått gjennom, blir endra utdata kopierte tilbake. Endrar kjeldefiler seg medan bygginga køyrer, stoppar ho utan å overskrive redigeringane. Den historiske nettkopien blir berre erstatta dersom ho har markørfila `.bygd-fra-lokalarkiv`.

Start lokal vising med:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Opne `http://127.0.0.1:8000/ballade/`. Bruk ein HTTP-tenar for å prøve søk og samanlikning; desse funksjonane hentar lokale datafiler. Den historiske kopien kan òg opnast direkte frå filsystemet, slik det er forklart i [rettleiinga for kjeldemappa](../balladearkiv/README.md).

Etter endringar:

```sh
python verktoy/bygg.py
python -m unittest discover -s testar -p 'test_*.py'
npm test
python verktoy/bygg.py --check
npx playwright install chromium
npm run test:browser
npm run test:ballade
npm run test:a11y
```

`--check` kontrollerer at ei ny, isolert bygging gir byte-identiske utdata. Testane omfattar registerdekning, adresser og vidaresendingar, søk, lesing, samanlikning, tastatur, kontrast og utvalde axe-core-reglar. Dei same kontrollane ligg i GitHub Actions.

Når stilane eller skripta blir endra, oppdater ressursversjonane i `ballade/index.html` eller `verktoy/bygg_felles.py` etter kva ressurs som er endra. Bygg på nytt før publisering, slik at lesarar ikkje får ein blanda versjon frå nettlesarcachen.

## Deling i sosiale medium

Dei moderne arkivsidene og dei gamle vidaresendingsadressene brukar det felles
biletet `bilete/lenkebilete-ballade.png` ved lenkedeling. Arkivframsida har ei eiga
skildring. Dei historiske kjeldefilene blir ikkje omskrivne.

Sjå [nettstadens README](../README.md#delingsvising-i-sosiale-medium) for
biletkoplingar, oppdatering og mellomlagra lenkjevisingar.

## Vidare vedlikehald og avgrensingar

Hald originalmateriale og avleidde opplysningar frå kvarandre. Nye namnekoplingar, titlar eller geografiske samordningar skal ha dokumentert grunnlag og liggje i dei aktuelle tilleggsa eller byggjeskripta. Kontroller både teksten og noteapparatet når visinga blir endra.

Den historiske prosjektskildringa seier at tekstbasen var ufullstendig, korrekturlesinga mot originaldokument mangelfull og enkelte typologiseringar usikre. Moderniseringa er ikkje ein ny korrektur eller ei ny vitskapleg tekstutgåve. Kjeldeteksten kan innehalde feil, historiske språkformer, manglande opplysningar og fleire dokument frå same songsituasjon.

Publisering skjer ved commit og push til GitHub og etterfølgjande GitHub Pages-bygging. Kontroller både testresultata og den offentlege sida; lokale endringar er ikkje offentlege før dei er publiserte.

### Samla kjeldevising

Oppskriftene viser historiske merknader før kortet «Kjelde og handskrift», deretter
«Utforsk vidare», bidragskort og arkividentifikatorar. `verktoy/ballade_avslutning.py`
flyttar visinga ved bygging og bevarer alle historiske tekstar; `ballade/arkiv/`
blir ikkje redigert. Redaksjonelt godkjende manuskriptlenkjer blir henta frå panelet
av `ballade/kjelder.js`. Automatiske forslag blir viste med merket «Ikkje sjekka av eit menneske».
Publikum kan røyste ja eller nei; redaksjonell godkjenning er ei eiga vurdering. Retting av ei lenkje krev ikkje ombygging av nettsida.
