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
npm run test:ballade
npm run test:a11y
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

Opne `http://localhost:8000/`. Testane brukar lokale arkivfiler, syntetiske data og mellombelse
filer. GitHub køyrer dei same kontrollane ved push og pull request.

## Publisering

Repoet er sett opp for **GitHub Pages**.

- Når du pushar til riktig branch, blir nettsida publisert
- Custom domene blir styrt av `CNAME`

## Lisens

Sjå [LICENSE](LICENSE).

## Balladearkivet

Balladearkivet på `/ballade/` byggjer på den tilsendte kopien av Balladearkivet
1997 frå Dokumentasjonsprosjektet. Originalmaterialet er bevart, og dei moderne
sidene har søk, register og lesefunksjonar.

I arbeidet har me òg sett til [Banjohans sitt Ballade-repo på GitHub](https://github.com/banjohans/Ballade).
Takk til Banjohans for arbeidet med å gjere Balladearkivet tilgjengeleg og for inspirasjonen til vår eiga løysing.

Sjå [den eigne README-en for Balladearkivet](ballade/README.md) for opphav,
datagrunnlag, modernisering, funksjonar, bygging og kontrollar.
[Kjeldemappa har ei eiga rettleiing](balladearkiv/README.md) for den historiske
nettkopien og dei eldre hjelpeverktøya.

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


## Delingsvising i sosiale medium

Framsidene for folkedans.net og Balladearkivet har eigne delingstitlar og
skildringar. Moderne sider og gamle arkivadresser får delingsbilete i ferdig
HTML, slik at delingsrobotar ikkje treng JavaScript:

- Alt under `/ballade/` brukar `ballade/bilete/lenkebilete-ballade.png`.
- Resten brukar `ballade/bilete/lenkebilete-folkedans-net.png`.

Begge bileta er 1200 × 630 pikslar. `verktoy/delingsmetadata.py` set tekst og
bilete gjennom `bygg_felles.py`. Dei historiske kjeldefilene blir ikkje endra.
Arkivbyggjarane fjernar delingskortet til framsida frå sidemalen før dei byggjer
undersidene, slik at undersidene ikkje arvar framsidetittelen.

Ved nytt bilete: bruk eit nytt filnamn, oppdater biletkoplinga og alternativteksten
i `delingsmetadata.py`, og køyr `python3 verktoy/bygg.py`. Behald tidlegare
publiserte bilete, sidan gamle innlegg kan vise til dei. Filene i `bilete/deling/`
er frå eit tidlegare utkast og blir ikkje brukte i dei noverande delingskorta.

Sosiale medium kan mellomlagre eldre kort. På Facebook kan ein be om ny henting
med [Sharing Debugger](https://developers.facebook.com/tools/debug/).

## Noteavspeling under Dansane

Kolonnen «Melodi» tilbyr pianospelaren på dei radene der ei avskrift er
knytt til rett songnamn, bok og side. Kolonnen blir skjult når den aktive
fana ikkje har melodiar. Fleire melodiar eller dansemåtar blir val i same
spelar. Lenka kan òg opnast som ei eiga side under `/melodi/`.

Kjeldene og vedlikehaldsrutinen står i [notar/README.md](notar/README.md).
Dei første 20 songane har 24 avspelingar frå *Norske folkedansar: songdansar*.
Køyr `python3 verktoy/bygg.py` etter rettingar i notane og
`npm run test:melodi` for nettlesarkontroll av spelaren.

Tilbakemeldingar og redaksjonell tekstredigering er dokumenterte i
[redaksjon/README.md](redaksjon/README.md#sideinnhald-og-tilbakemeldingar).
Den offentlege tilbakemeldingsknappen blir lagd til ved pakking til Pages.

## Offentleg endringslogg

Endringsloggen ligg på `/endringslogg/` og opnar som modal frå den felles kolofonen.
Utan JavaScript går lenkja til den vanlege sida. Fanene skil Folkedans.net frå
Balladearkivet; innhaldet er det same i begge visingane.

Legg nye, lesarvenlege oppføringar i `innhald/endringslogg.json`, med dato, nettstad,
kort tittel og nokre få punkt. Samle små rettingar. Bruk `reconstructed: true` og
kjeldecommit(ar) for eldre oppføringar; ikkje presenter innsjekkingsdato som sikker
publiseringsdato. Nye oppføringar skal gjelde endringar som faktisk blir publiserte.
Folkedanspedia skal haldast utanfor endringsloggen for Folkedans.net inntil
brukaren seier noko anna. Dette gjeld òg ved publisering av endringar i prototypen.

`python3 verktoy/bygg.py` byggjer sida og oppdaterer dei felles footerlenkjene.
`npm run test:endringslogg` prøver modal, faner, tastatur og vising utan JavaScript.
