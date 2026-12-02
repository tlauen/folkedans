# Manuelle noteavskrifter til Dansane

`songdansar.json` er kjelda for pianospelaren i tabellen under Dansane.
Ho inneheld dei 20 songane brukaren valde frå *Norske folkedansar:
songdansar* (1985), med 24 avspelingar: to tonar til både Horpa og Ormen
Lange, og to dansemåtar til Kråkevisa og Per Spelmann.

Brukaren opplyser at Noregs Ungdomslag eig rettane til boka og at brukaren
har løyve til å bruke innhaldet. Dette er ikkje ein fri lisens til boka.
NB-bok-ID er `e9e39468a63b5e2ab61f1590c22353aa`. Kvar avskrift har eigne
sidereferansar. Den eksisterande tabellkjelda er `NF:S`.

Avskriftene er lagde inn manuelt frå NB-sidebileta og kontrollerte visuelt
av ein annan lesar. Oppdaga tone- og forteiknsfeil er retta. Berre Falkvord
er vurdert av brukaren ved lytting; dei andre er klargjorde for lytting,
utan at den visuelle kontrollen blir framstilt som ei musikalsk godkjenning.

## Dataformat og vedlikehald

- `songs` koplar tabellnamn/alias, kjeldekode og nøyaktig sidetal til ein song.
  Namnet åleine er ikkje nok: ei rad frå ei anna bok skal ikkje få denne
  melodien. `Nordlandsvise` har òg aliaset `Nordlandsvisa`, som tabellen brukar.
- `tracks` inneheld melodivariantar, taktartar, sidereferansar og avskrift.
  Ein tone er til dømes `["Bb4", 0.5]`: Bess i oktav 4, med lengd lik ein
  åttandedel. Lengder er i firedelsslag, uavhengig av taktart. `null` er pause.
- `ties` koplar saman to skrivne notar til éin halden tone. Indeksane er
  nullbaserte. Fraseringsbogar mellom ulike tonar er ikkje bindebogar.
- `play_order` er nullbasert rekkjefølgje ved repetisjonar. Bind deg ein
  blomekrans spelar begge dei repeterte delane to gonger.
- Obligatoriske opptaktar er med. Valfrie opptaktar i parentes er utelatne
  og dokumenterte. Fermatar og ritardando har ikkje fått oppdikta varigheit.
- `uncertainties` må vere tom før bygging. Eit uavklart lesepunkt skal løysast
  mot kjelda, ikkje skjulast ved å tvinge taktsummen til å stemme.
- `tempo` er slag per minutt med lengd `beat_unit` i firedelsslag. Til dømes
  er `tempo:80, beat_unit:1.5` punktert firedel = 80 i 6/8. Tempoet er ei
  avspelingsinnstilling der ikkje ei presis metronomangiving er gitt.

Køyr `python3 verktoy/bygg.py` etter endringar. `bygg_melodiar.py` lagar
`melodi/data/*.json`, `skript/kjelder/melodiar.js` og spelarsidene under
`melodi/`. Desse skal ikkje redigerast direkte. Bygginga kontrollerer
bindebogar og avspelingsrekkjefølgje utan å fylle inn manglande notar.

Nettsida køyrer utan serverkode. Notefila blir henta først når spelaren
blir opna; pianoopptaka først ved avspeling. Pianoopptaka er Salamander
Grand Piano av Alexander Holm, CC BY 3.0, henta frå Tonejs/audio. Dei ligg
uendra under `melodi/piano/`, saman med opphavsteksten. Spelet tilpassar
tonehøgda og notelengda. Kvart stykke brukar same pianoklang som demoen.

Denne kjeldemappa og dei tidlegare `demo/`-mappene blir ikkje tekne med i
GitHub Pages-utgåva.

## Kontrollar

`npm test` og Python-testane dekkjer mellom anna kjeldekoplingar, avvising
av feil bindebogar, triolar og repetisjonar. `npm run test:melodi` prøver
alle 24 utgåvene i ein ekte nettlesar, med lokale filer og syntetiske
tabellrader. Han kontrollerer òg fokus, Escape/lukking, mobil, feil ved
henting, variantbyte, tempo/pause/stopp, gjentaking og tilgjenge med axe.
