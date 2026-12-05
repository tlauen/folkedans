# Songdansboka – publiseringsutval

Publiseringsutvalet 5. desember 2026 legg til 87 songar med 90 melodivariantar frå *Norske folkedansar: songdansar* (1985). Dei 25 tidlegare songane er tekne vare på. Hovudregisteret har dermed alle dei 112 songane i boka.

13 av dei nye songane har avspeling av alle 301 versa med skandering. Haugebonden og Knut liten og Sylvelin har to dansemåtar kvar: 15 spelarar og 355 vers når variantane blir talde kvar for seg. Kjeldebilete kan opnast ved kvart vers. Nedlastbar MusicXML og noteteikninga gjeld førsteversmelodien.

Dei tre attståande songane er avklarte av brukaren 5. desember 2026 og publiserte:

- Herekall lever fredlaus: det vesle svarte teiknet er ignorert som feiltrykk. Skanderingsspelaren har alle 24 vers frå sidene 128–130. Den indre valfrie opptakta er ein firedel. Trykte halvnotar i vers 18 og 21 er førte som uttrykkelege lengingar.
- Bukkevisa: 4/8, stadfesta av brukaren.
- Å eg ser på deg: 3/4 som grunntakt. Dei skrivne tonelengdene og dei ulikt lange taktane er bevarte utan utfylling.

[Avklaringslista](https://folkedans.net/melodi/avklaringar/) viser avgjerdene og originalnotane. Det står ingen uavklarte songar att i dette utvalet. Lokale arbeidsutkast er ikkje tekne med i publiseringa.

## Kjelder og etterprøving

`notar/songdansar.json` inneheld dei ferdige melodiane. `book_notation` bevarer dei kontrollerte XML-filene med bokas linjebrot, førslag, triolar og merknader. `verktoy/boknotasjon.py` har notasjonstillegga og den same dokumenterte regelen for avspeling av førslag som i prøvelyttinga. Nye XML-filer og tidslinjer er samanlikna med dei lokale, prøvde utkasta.

`skandering-songdansar.py` inneheld den manuelle skanderingsavskrifta. Kompilatoren `verktoy/songdansskandering.py` avviser uavklarte toneval og gjetta taktfylling. Lengingane i Bendik og Årolilja vers 20 og Iddane Hermund vers 42 er avlesne frå trykket og førte uttrykkeleg. Notemarkøren held seg på den lengde tonen og følgjer den justerte tidsplasseringa vidare. Haldetonane i Stigelin og Iddane Hermund vers 9 er dokumenterte i kjelda og ved spelaren.

Tempo er avspelingsforslag. Teknisk kontroll og visuell avlesing er ikkje ei menneskeleg gjennomlytting. Dei eksisterande redaksjonelle melodi- og tempovala blir ikkje erstatta ved innlegginga. Nye boktilknytingar blir berre etablerte når ei melodigruppe først blir lagd til, slik at seinare migreringar ikkje gjenopprettar redaksjonelt fjerna lenkjer.

## Kontroll

- Python-testane kontrollerer alle tidslinjer, dei 355 skanderingsversa, bindebogar, publiseringsgrensa og avklaringslista.
- `npm run test:songdansar` kontrollerer alle 87 nye songspelarar og 15 skanderingsspelarar i nettlesar, med originalbilete, notemarkør, opptaktsval, brei/smal vising og dei avlesne lengingane.
- Databaseinnlegginga er prøvd på ei mellombels Neon-grein. Eksisterande melodiversjonar, tempo, tilbakemeldingar og listerader er samanlikna før og etter.
- `python3 verktoy/bygg.py --check` kontrollerer at dei innsjeka sidene kan byggjast på nytt.
