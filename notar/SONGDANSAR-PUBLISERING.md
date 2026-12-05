# Songdansboka – publiseringsutval

Publiseringsutvalet 5. desember 2026 legg til 84 songar med 87 melodivariantar frå *Norske folkedansar: songdansar* (1985). Dei 25 tidlegare songane er tekne vare på. Hovudregisteret har dermed 109 av dei 112 songane i boka.

12 av dei nye songane har avspeling av alle 277 versa med skandering. Haugebonden og Knut liten og Sylvelin har to dansemåtar kvar: 14 spelarar og 331 vers når variantane blir talde kvar for seg. Kjeldebilete kan opnast ved kvart vers. Nedlastbar MusicXML og noteteikninga gjeld førsteversmelodien.

Tre songar er haldne utanfor avspelinga. Den offentlege lista ligg på [/melodi/avklaringar/](https://folkedans.net/melodi/avklaringar/):

- Herekall lever fredlaus, side 128: lite teikn før F4 på «han» i trykt takt 9. Må avklarast som forsiring eller trykkteikn; ingen tone er gjetta. Dette hindrar også skanderingsspelaren med 24 vers på sidene 128–130.
- Bukkevisa, side 210: taktartstalet manglar i trykket. 2/4 i arbeidsutkastet er ei tolking som må vurderast før publisering.
- Å eg ser på deg, side 230: taktartsfeltet viser berre eit 4-tal, og dei avlesne notelengdene gir ulike taktlengder. Taktart og varigheiter må avklarast.

`avklaringar.json` er kjelda til lista, med originalnotar og NB-lenkjer. Uavklarte MusicXML-utkast og andre lokale arbeidsfiler er ikkje tekne med i publiseringa.

## Kjelder og etterprøving

`notar/songdansar.json` inneheld dei ferdige melodiane. `book_notation` bevarer dei kontrollerte XML-filene med bokas linjebrot, førslag, triolar og merknader. `verktoy/boknotasjon.py` har notasjonstillegga og den same dokumenterte regelen for avspeling av førslag som i prøvelyttinga. Nye XML-filer og tidslinjer er samanlikna med dei lokale, prøvde utkasta.

`skandering-songdansar.py` inneheld den manuelle skanderingsavskrifta. Kompilatoren `verktoy/songdansskandering.py` avviser uavklarte toneval og gjetta taktfylling. Lengingane i Bendik og Årolilja vers 20 og Iddane Hermund vers 42 er avlesne frå trykket og førte uttrykkeleg. Notemarkøren held seg på den lengde tonen og følgjer den justerte tidsplasseringa vidare. Haldetonane i Stigelin og Iddane Hermund vers 9 er dokumenterte i kjelda og ved spelaren.

Tempo er avspelingsforslag. Teknisk kontroll og visuell avlesing er ikkje ei menneskeleg gjennomlytting. Dei eksisterande redaksjonelle melodi- og tempovala blir ikkje erstatta ved innlegginga. Nye boktilknytingar blir berre etablerte når ei melodigruppe først blir lagd til, slik at seinare migreringar ikkje gjenopprettar redaksjonelt fjerna lenkjer.

## Kontroll

- Python-testane kontrollerer alle tidslinjer, dei 331 skanderingsversa, bindebogar, publiseringsgrensa og avklaringslista.
- `npm run test:songdansar` kontrollerer alle 84 nye songspelarar og 14 skanderingsspelarar i nettlesar, med originalbilete, notemarkør, opptaktsval, brei/smal vising og dei avlesne lengingane.
- Databaseinnlegginga er prøvd på ei mellombels Neon-grein. Eksisterande melodiversjonar, tempo, tilbakemeldingar og listerader er samanlikna før og etter.
- `python3 verktoy/bygg.py --check` kontrollerer at dei innsjeka sidene kan byggjast på nytt.
