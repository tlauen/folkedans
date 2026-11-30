# folkedans

Statisk nettside for `folkedans.net` med songar, innhaldssider og eit interaktivt oppslag (framsida).

Denne README-en er skriven for at nokon utanfor prosjektet skal forstå korleis nettsida heng saman, kvar innhaldet ligg, og korleis ein kan oppdatere det.

## Kva nettsida består av

1. **Statiske HTML-sider** (felles innhald og balladearkiv blir generert ved bygging)
2. **Interaktiv framside** som fyller inn tabellen dynamisk frå CSV-kjelder (Google Sheets)
3. **Ordliste/metadata** for forkortingar som visast som knappar/bobler i tabellen

## Kva som driv framsida (`index.html`)

`/index.html` inneheld ikkje selve innhaldet i tabellen. I staden:

- Faner og tabell-liste startar i JS (`skript/app.js`)
- Tabellrader blir henta frå **CSV-filer** definert i `skript/kjelder/kjelde-lister.js`
- Forkortingar/“kjelde-koder” blir slått opp i `skript/kjelder/kjelde-ordliste.js`

Kort sagt:

- `window.KJELDER` (i `skript/kjelder/kjelde-lister.js`) definerer kva “kategoriar” fanene viser, og kvar CSV-en for kvar kategori ligg
- `app.js` lastar CSV (med lokal `localStorage`-cache for fart), parse-r den med PapaParse, og byggjer ein DataTables-tabell
- “Kjelder”/lenker og “Rettleiing”-lenker blir genererte basert på ordlista (ordliste-mappinga)

## Kvar innhaldet ligg

- `index.html`: framside (tabell + faner)
- `song/`: kvar song har si eiga mappe (t.d. `song/bilbokvad-ii/index.html`)
- `innhald/`, `kjelder/`, `om/`: statiske innhaldssider
- `delar/`: gjenbrukbare HTML-inkluderingar (topp/kolofon)
- `skript/`:
  - `app.js`: byggjer tabellen og eigne lenkeknappar/bobler
  - `inkluder.js`: lastar inn HTML-delar og set “active side”-markering
  - `kjelder/`:
    - `kjelde-lister.js`: lista over CSV-kjelder (faner/kategoriar)
    - `kjelde-ordliste.js`: ordliste som gjer at forkortingar blir til tittel/tekst/url/nb-link

## Slik oppdaterer ein innhald (typisk arbeidsflyt)

1. **Legg til/endre rader (songdans-datatabellen)**
   - Oppdater Google Sheets-arket som ligg bak CSV-URL-ane i `skript/kjelder/kjelde-lister.js`
   - Sørg for at CSV-formatet har kolonnenamn som `app.js` forventar (t.d. `Namn`, `Kategori`, `Kjelde`, `Sidetal`, `Rettleiing`, `Vers`, `Brigde`).

2. **Endre metadata/lookup for forkortingar**
   - Oppdater `skript/kjelder/kjelde-ordliste.js` for å endre mappingar som blir brukt til å lage lenkeknappar/bobler og nb.no-lenker.

3. **Legg til ny kategori/fane**
   - Legg til ei ny oppføring i `window.KJELDER` i `skript/kjelder/kjelde-lister.js`
   - Set `key` (som styrer URL-hash), `namn` (visningsnamn) og `csv` (Google Sheets CSV-lenke)

4. **Oppdatere individuelle songsider**
   - Alle songane kan redigerast i `song/<slug>/tekst.md`.
   - Vers er skilde med tom linje, omkved med `>`, merknad med `:::merknad`. Sidemal og visning ligg i `index.html` og `skript/songtekst.js`.
   - Mellomtitlar blir skrivne som `## Tittel`, med tom linje før og etter. Versnummereringa startar på 1 att etter kvar mellomtittel.
   - Omkvedlinjer med `>` kan òg stå inni eit vers utan tomme linjer rundt. Dei blir viste i kursiv, og verset får framleis berre eitt versnummer.

## Lokal utvikling og kontroll

Installer byggjeavhengigheiter i eit virtuelt miljø:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci --ignore-scripts --no-audit --no-fund
```

Etter endringar i songmetadata, felles navigasjon eller balladearkivet:

```sh
python verktoy/bygg.py
python -m unittest discover -s testar -p 'test_*.py'
npm test
python verktoy/bygg.py --check
npx playwright install chromium
npm run test:browser
```

Byggjekommandoen arbeider i ei mellombels mappe. Arkivkopi, søkedata,
balladesider, songoversikt, toppmeny og kolofon blir bygde og kontrollerte før
endra utdata blir kopierte tilbake. Dersom du redigerer kjeldefiler medan
bygginga køyrer, stoppar ho utan å overskrive endringane dine. `--check` kontrollerer at ei isolert
nybygging gir byte-identiske filer. Markørfila for den genererte arkivkopien
er med i Git, slik at bygging òg fungerer i ein fersk klone. Ukjende mapper
utan markør blir framleis ikkje overskrivne.

Nettsida krev ingen køyrande applikasjonsserver. For lokal vising:

```sh
python -m http.server 8000
```

Opne `http://localhost:8000/`. Testane bruker syntetiske data og mellombelse
filer. GitHub køyrer dei same kontrollane ved push og pull request.

## Publisering

Repoet er sett opp for **GitHub Pages**.

- Når du pushar til riktig branch, blir nettsida publisert
- Custom domene blir styrt av `CNAME`

## Lisens

Sjå [LICENSE](LICENSE).

## Balladearkivet

`ballade/index.html` er inngangssida på `/ballade/`. `ballade/arkiv/` inneheld den publiserbare kopien av Balladearkivet 1997, med opphavleg utsjånad.

Alt kjeldemateriale og hjelpeverktøy ligg samla i `balladearkiv/`. Den tilsendte kjelda i `balladearkiv/balladearkivet/` er urørt. Tidlegare nedlastingar, teljing og lokale bygg er bevarte i same mappe. Sjå [rettleiinga](balladearkiv/README.md) og [lenkjekontrollen](balladearkiv/lokal-kontroll.json).

Bygg heile nettstaden med `python verktoy/bygg.py` frå repo-rota.
`ballade/index.html` er felles sidemal for balladane. `delar/topp.html` og
`delar/kolofon.html` er kjeldene til navigasjonen på alle sidene. Endre
kjeldemalane og bygg på nytt; dei ferdigbygde delane er merkte med kommentarar
og blir oppdaterte automatisk.

### Modernisert vising og søk

Kvar `ballade/<adresse>/index.html` inneheld ferdig HTML med rett overskrift,
innhald, brødsmular og lenkjer. Sidene kan lesast utan JavaScript.
`ballade/ballade.js` handterer søket og sender eldre `?side=<arkivsti>`-lenkjer
vidare til dei lesbare adressene. Den historiske kopien under `/ballade/arkiv/`
blir ikkje endra.

Søket omfattar balladetitlar og TSB-nummer, ikkje fulltekst i versa.
`ballade/sok-titlar.json` er ein liten indeks med ferdige lenkjer, som berre
blir henta når brukaren søkjer. `ballade/sok.json` inneheld metadata til
byggjeskripta og blir ikkje lasta av nettlesaren. Det komplette URL-kartet blir
berre henta ved opning av eldre `?side=`-lenkjer.

## Balladearkivet: lesbare adresser

`verktoy/bygg_ballade_urlar.py` byggjer URL-kart og HTML frå
`ballade/arkiv/` og sidemalen. `ballade/genererte-sider.json` held oversikt over
sidene og gamle adresser som skal gi statiske vidaresendingar. Eventuelle vidaresendingar verkar utan JavaScript.
Dei gamle namnlause adressene for dei seks etterregistrerte balladane er
fjerna etter eigaren sitt ønske. Variantnummera følgjer lista i arkivet.
Den komplette `_fnote.html`-utgåva blir brukt der ho finst, med tekst, fotnotar
og ekstra opplysningar. Manglande historiske hjelpelenkjer blir merkte som
utilgjengelege i den nye visinga. Originalarkivet blir ikkje endra.

## Songoversikt og CSV-lenkjer

Songane blir framleis redigerte i `song/<namn>/tekst.md`. Bygginga hentar
kjeldemetadata derifrå og legg songoversikta direkte i `innhald/index.html`.
Nettlesaren treng ikkje hente alle songsidene for å vise oversikta.
Bilbokvædi-oversikta blir bygd frå `bilbokvadi/songar.json`, med titlar frå
Markdown-filene for dei ferdige songane.

`skript/kjelder/kjelde-lister.js` er einaste konfigurasjon av CSV-kategoriar.
Reine tekstfelt blir viste som tekst. URL-ar blir validerte før dei blir
klikkbare. Lesaren toler dei eldre cellene med HTML-restar etter nettadressa.
`verktoy/csv-rettingar.json` listar dei fem cellene som òg bør rettast i sjølve
Google-arket, med noverande og tilrådd verdi. Fleire lenkjer i same celle skal
stå på kvar si linje. Testane kontrollerer alle dei seks resulterande lenkjene.

## Etterregistrerte balladar

`verktoy/ballade_tillegg.json` gir namn og gruppe til seks balladar som manglar
i hovudregistra i originalarkivet. Bygginga brukar dei originale variantlistene
under `lister/tema_titler/`, tek titlane med i alfabetisk register, TSB-register,
gruppelister, relevante tematiske underlister og søket, og rettar dei tomme
overskriftene på oppskriftene. Originalmaterialet blir ikkje endra.
`genererte-sider.json` registrerer òg adresser som uttrykkjeleg er tekne ut;
bygginga fjernar berre desse genererte HTML-filene.

## TSB-katalogen

`ballade/tsb-katalog.pdf` er ei komprimert nedlastingsutgåve av den opplasta
katalogen, med alle 332 sider og den søkbare teksten bevart. Den store
originalfila med namnet `Jonsson_Bengt_R-The_Types_of_the_Scandinavian_Medieval_Ballad.pdf`
er bevart lokalt og ignorert av Git og bygginga. Ho blir ikkje overskriven.
Framsideteksten og rekkjefølgja på dei vanlege innhaldsbolkane blir redigerte
direkte i `ballade/index.html`. Berre dei merkte fellesdelane blir genererte.

## Geografisk register

`verktoy/bygg_geografi.py` byggjer `ballade/geografi/` frå stadfelta i dei
opphavlege oppskriftene. Registeret har områdeoversyn, stadlister og lenkjer til
kvar oppskrift. Variantsidene har lenkjer tilbake til sitt geografiske register.
Originalstadteksten blir alltid vist i lista.

`verktoy/geografi.py` samordnar teiknsetjing og nokre dokumenterte stavemåtar,
men tilordnar ikkje einslege stadnamn til eit fylke ved gissing. Historiske
fylkesnamn og uttrykkjelege område frå kjelda er brukte; ukjende, usikre og
samansette stadopplysningar har eigne samlingar. `geografi/oversyn.json` held
oversikt over utdata og teljingar. Testane kontrollerer at kvar oppskrift finst
nøyaktig éin gong i stadlistene, og at originale stadtekstar blir bevarte.


### Tekstsøk og lesefunksjonar i Balladearkivet

Søk omfattar alle 3 714 oppskriftene med tilhøyrande merknader. Vel mellom alt,
tittel/TSB/BIN, tekst/merknader og eksplisitt merkt omkvede. Alle søkjeord må
finnast; diakritikk og æ/ae, ø/o blir jamstilte berre i søkjeforma. Kjeldeteksten
blir aldri endra. Søk kan kombinerast med balladegruppe, geografiregisterets område,
oppskrivar og hundreår. Berre eintydige årstal og uttrykkjelege tiår blir plasserte
på hundreår; andre dateringar har valet «Uavklart datering». Stadfilteret er ei
registervising utan kart. Søk, filter og sidetal ligg i URL-en. Resultat blir viste
med 25 oppskrifter per side, treffutdrag og lenkje tilbake frå oppskrifta.

`verktoy/bygg_balladesok.py` byggjer `ballade/sok-oppskrifter.json` frå den
historiske arkivkopien. Indeksen blir henta først ved søk, opning av filter eller
samanlikning. Vanleg lesing og register krev ikkje indeksen. Omkvedesøk finn berre
tekst merkt med REFRENG eller den historiske feilskrivinga REFENG; umerkte omkvede
kan finnast i vanleg tekstsøk. Indeksen er avleidd søkjedata, ikkje ei ny tekstutgåve.

På oppskriftssidene finst fullskjermlesing (Escape lukkar), utskrift/PDF med alle
merknader og kjeldereferanse, og kopiering av referanse med BIN, TSB, signatur og
rein sideadresse. Utan tilgang til utklippstavla blir referansen vist i eit
tekstfelt for manuell kopiering. Samanlikning tek to BIN-nummer i ein delbar URL,
viser heile oppskrifter med merknader og lar begge sider byte til andre variantar.
På mobil har samanlikninga tastaturstyrte faner. Funksjonane endrar ikkje kjeldene.

Innsamlarregisteret samlar berre dokumenterte, eksplisitte alias. Første kopling er
S. Bugge/S.Bugge → Sophus Bugge, dokumentert ved oppskrift `a004_002` som har fullt
namn i SAMLAR og forkorting i SIGNATUR. Grunnlaget er lenkja frå personoppføringa;
alle rå namneformer og gamle registeradresser er bevarte. Usikre og samansette namn
blir ikkje automatisk kopla. Alias ligg i `verktoy/personregister.py`.

Ekstra nettlesarkontroll: `npm run test:ballade` (Chromium frå Playwright, eller
`FOLKEDANS_BROWSER` med sti til lokal nettlesar). Kontrollerer tekst/omkvedesøk,
kombinerte filter, paginering, retur, samanlikning og gjenopning frå URL, mobil,
tastatur, fullskjerm, kjeldereferanse, utskriftsvising og ny prøving etter nettverksfeil.
