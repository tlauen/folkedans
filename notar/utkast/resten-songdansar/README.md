# Lokale MusicXML-utkast – resten av songdansboka

**Publisert 5. desember 2026:** 84 nye songar med 87 melodivariantar, og skanderingsavspeling for 12 songar. Sjå [melodiane](https://folkedans.net/melodi/) og [avklaringslista](https://folkedans.net/melodi/avklaringar/). Herekall lever fredlaus, Bukkevisa og Å eg ser på deg er haldne att. Mappa nedanfor er arbeidsarkivet frå før publiseringa, inkludert dei upubliserte utkasta.

I den opphavlege arbeidsøkta fekk alle dei **87 attståande songane** i *Norske folkedansar: songdansar* ei lokal avskrift: **85 songar med 88 melodivariantar til prøvelytting**, og **2 uavklarte songar** med kvar si MusicXML-fil. Det er 90 MusicXML-filer i alt. Dei 25 songane som alt finst i hovudregisteret er ikkje endra. `status.json` fører alle 112 songane; ingen står att som «ikkje avskrive».

Avskriftene er manuelt lesne frå sidebileta. `avskrifter.py` er arbeidskjelda. `songdansar.json` er den genererte kjelda til MusicXML-filene og tidslinjene. Dei tre eldre utkasta til Liten Lavrans og Haugebonden er importerte frå `../neste-songar/songdansar.json` og kontrollerte på nytt. Resten er nye avskrifter. Spelarane inneheld førsteverset og omkvedet, med særskilde variantar der dansemåten krev det.

## Prøvelytting og bygging

Frå rota av folkedans-repoet (Python treng Pillow):

```sh
/private/tmp/folkedans-bok-venv/bin/python verktoy/bygg_songdansutkast.py
node --experimental-strip-types verktoy/kontroller_songdansutkast.mjs
/private/tmp/folkedans-bok-venv/bin/python verktoy/bygg_songdansskandering.py
/private/tmp/folkedans-bok-venv/bin/python verktoy/kontroller_songdansskandering.py
python3 -m http.server 8766 --bind 127.0.0.1 --directory /private/tmp/songdansar-rest-vising
```

Opne <http://127.0.0.1:8766/> eller [skanderingsspelarane](http://127.0.0.1:8766/skandering.html). Songane står i bokrekkjefølgje. Dei to uavklarte avskriftene har eigne lenkjer til MusicXML og originalnotar nedst på sida.

Venv-stien er lokal for denne arbeidsøkta; byggjeskriptet kan òg køyrast med ein annan Python med Pillow installert. Bygginga brukar lagra kjeldebilete og treng ikkje nett. Førehandsvisinga under `/private/tmp` kan byggjast på nytt etter omstart. Ho brukar eksisterande spelarkode og lydfiler gjennom lokale symbolske lenkjer, og skriv ikkje til redaksjonstenesta.

`musicxml/` kan opnast i ein annan notespelar. `originalnotar/` inneheld utsnitt til jamføring, og `kjelder/` heile notesider og registrerte sider med skandering. `boknotar.json` oppgir trykt side, biletsekvens, URL, utsnitt og SHA-256, også for melodiar over fleire sider. Sideindeksen i NB-visaren er ikkje kontrollert og er sett til null. «Je veit ei vakker jente» står på notesida 312, medan listeoppføringa viser til tekstsida 313; begge sidetala er registrerte.

## Kontroll og avgrensingar

- 88 MusicXML-filer er kontrollerte for parsing, tonehøgder, notelengder, tidslinje, toneart, tal på tekststavingar, førslag og normaliseringsrunde. Dette kontrollerer samsvar med den manuelle datakjelda; det er ikkje ein uavhengig musikalsk fasit.
- Nettlesarkontrollen omfattar alle 85 songspelarsidene og 88 variantar, på brei og smal skjerm. Han kontrollerer også originalbileta, markøren etter tre firedelar av melodien og stille indre opptakter. Avspelingsstart er prøvd; kvar melodi er ikkje lytta gjennom av eit menneske.
- Tempo er forslag til avspeling, ikkje metronomtal frå boka. Slageininga følgjer kvar avskrift. Ritardando, fermate og ord som «noko langsammare» får ikkje oppdikta ekstra tid eller tempoendring.
- Valfrie opptakter ligg utanfor tekststavingane. I den lokale prøvelyttinga gjeld opptaktsvalet også dei registrerte indre opptaktene, og dei er stille som standard. Sungne opptakter står urørte. Kjelde-MusicXML bevarer dei trykte tonane; stillevalet endrar berre prøvelyttinga og held på tida. `provelytt.js` er den lokale tilpassinga; den offentlege spelarkoden er ikkje endra.
- Linjeskift er registrerte og eksporterte. Smale skjermar kan få fleire linjer for lesbarheita. Kjeldemerknader blir også bevarte i den lokale noteteikninga.
- Førslag i Åsmund Frægdegjeva, På Vossevangen, Anne Knutsdotter og Strilevise er skrivne som små førslagsnotar. Prøvespelaren låner litt tid frå hovudnoten; denne fordelinga er ein avspelingskonvensjon.
- Korte taktar er bevarte utan taktfylling, mellom anna i Alle mann hadde fota, Friarvise frå Aust-Agder, Vesle guten oppi bakken og Elskhugstemna. Oppdelte opptakter inne i E gjekk me opp te Sæterli og Skreddarsveinen er bevarte.
- Bukkevisa manglar lesbart taktartsmerke i trykket. 2/4 er uttrykkeleg registrert som arbeidsverdi, ikkje som avlesen taktart.
- Sporven sat på lyudør’n brukar førsteversrytmen med oppovervend stamme i dei delte rytmane; alternativ rytme er ikkje feiltolka som akkordar. Skreddarsveinen har variant med og utan tillegget. Melodiar som skiftar taktart er samla i éi avskrift per melodi.
- Skandering er registrert for 13 av dei nye songane. **12 songar har no heilesongspelar med alle 277 versa**, i 14 melodivariantar (331 avspelte vers når variantane blir talde kvar for seg). Haugebonden og Knut liten og Sylvelin har begge dansemåtane. Herekall lever fredlaus ventar på avklaring av grunnmelodien. Sjå [skanderingsarbeidet](skandering/README.md). `scanning: null` tyder ikkje ferdig undersøkt.

Nettlesarkontrollen kan køyrast på nytt med Playwright og installert Chromium:

```sh
CHROMIUM_EXECUTABLE=/sti/til/Chromium node notar/utkast/resten-songdansar/kontroller-nettlesar.cjs
```

Skjermbilete blir lagra under `/private/tmp/songdansar-resten/nettlesar/`.

## Uavklarte kjeldestader

**Herekall lever fredlaus, side 128:** Eit lite teikn før F4 på «han» i trykt takt 9 er uavklart. Det er ikkje lagt til ein gjetta forsiringstone.

**Å eg ser på deg, side 230:** Taktartsfeltet viser berre eit 4-tal under notelina, og dei bokstavleg avlesne notelengdene gir ulike taktlengder. 4/4 i XML-fila er berre ein teknisk arbeidsverdi. Taktarten og varigheitene må avklarast før fila blir teken inn i prøvelyttinga.

Begge filene har konkrete merknader og er haldne utanfor spelarar og tidslinjer.

Dette er teknisk kontrollerte arbeidsutkast, ikkje ei menneskeleg musikalsk godkjenning. Prøvelytt og jamfør før publisering. Ingen offentlege sider, databasar, historikk eller tempoval er oppdaterte.
