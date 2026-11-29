# folkedans

Statisk nettside for `folkedans.net` med songar, innhaldssider og eit interaktivt oppslag (framsida).

Denne README-en er skriven for at nokon utanfor prosjektet skal forstå korleis nettsida heng saman, kvar innhaldet ligg, og korleis ein kan oppdatere det.

## Kva nettsida består av

1. **Statiske HTML-sider** (ingen byggesteg)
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

## Lokal utvikling

Fordi dette er statisk, kan du køyre ein enkel webserver frå repo-rota:

```bash
python3 -m http.server 8000
```

Opne:

- `http://localhost:8000/`
- `http://localhost:8000/tiptap-editor.html` (dersom du bruker editoren)

## Publisering

Repoet er sett opp for **GitHub Pages**.

- Når du pushar til riktig branch, blir nettsida publisert
- Custom domene blir styrt av `CNAME`

## Lisens

Sjå [LICENSE](LICENSE).

## Balladearkivet

`ballade/index.html` er inngangssida på `/ballade/`. `ballade/arkiv/` inneheld den publiserbare kopien av Balladearkivet 1997, med opphavleg utsjånad.

Alt kjeldemateriale og hjelpeverktøy ligg samla i `balladearkiv/`. Den tilsendte kjelda i `balladearkiv/balladearkivet/` er urørt. Tidlegare nedlastingar, teljing og lokale bygg er bevarte i same mappe. Sjå [rettleiinga](balladearkiv/README.md) og [lenkjekontrollen](balladearkiv/lokal-kontroll.json).

Bygg dei publiserbare arkivsidene frå repo-rota med:

```sh
python3 balladearkiv/bygg_lokalt.py
```

Skriptet oppdaterer `ballade/arkiv/` direkte. Inngangssida `ballade/index.html` brukar felles toppmeny og stilark og blir redigert separat. Det trengst ikkje lenger kopiering mellom to prosjekt.

### Modernisert vising og søk

Kvar `ballade/<adresse>/index.html` inneheld ferdig HTML med rett overskrift,
innhald, brødsmular og lenkjer. Sidene kan lesast utan JavaScript.
`ballade/ballade.js` handterer søket og sender eldre `?side=<arkivsti>`-lenkjer
vidare til dei lesbare adressene. Den historiske kopien under `/ballade/arkiv/`
blir ikkje endra.

Søket omfattar balladetitlar og TSB-nummer, ikkje fulltekst i versa. `ballade/sok.json` gir søkedata og koplingar frå tekst-/fotnotesider til variantlister. Etter oppdateringar av arkivmaterialet kan indeksen byggjast på nytt med `python3 balladearkiv/lag_sok.py` (krev `beautifulsoup4`).

## Balladearkivet: lesbare adresser

Køyr `python3 verktoy/bygg_ballade_urlar.py` etter endringar i arkivregisteret
eller `ballade/index.html`. Skriptet krev `beautifulsoup4` og byggjer `ballade/urlar.json` og ferdige
HTML-sider for statisk hosting. Innhaldet kjem frå `ballade/arkiv/`, og den
felles sidemalen kjem frå `ballade/index.html`. Endre desse kjeldene og bygg på
nytt ved varige innhalds- eller malendringar; dei genererte sidene blir
overskrivne ved neste bygg.
Variantnummera følgjer variantlista i arkivet. Dei 32 tekstane som ikkje står
i søkeindeksen sine variantlister, får tittel og arkivkode i adressa.
Lesaren brukar den komplette `_fnote.html`-utgåva der ho finst; denne inneheld
både tekst, fotnotar og ekstra opplysningar. Historiske arkivfiler er urørte.
