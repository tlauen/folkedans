# Skandering og samanhengande avspeling

Visinga ligg på `/melodi/<song-id>/heile-songen/`, òg lokalt på port 8765.
Ho er slått på for 34 songar med til saman 39 melodivariantar.
Ho brukar den same notespelaren, notemarkøren
og pianolyden som nettsida. Notane til første vers står øvst, og alle
versa med skandering står etter kvarandre. «Spel heile songen» spelar alle
versa med omkvede og markerer gjeldande staving. MusicXML-nedlastinga gjeld
første vers.
Tempo og slageining blir henta frå melodi-API-en. Visinga sender ikkje røyster
eller rettingar.
Skanderingsavskriftene er eigne, kontrollerte avspelingar. Opplasta MusicXML
og redaksjonelle val i den vanlege førsteversspelaren blir ikkje overskrivne.

## Kjelde og tolking

Forklaringa på side 17–18 definerer notelengder og skil teikn oppå kvarandre
(éin tone med summert lengd) frå teikn side om side (fleire tonar på same staving).
`skandering-falkvord.json` er ei **manuell avlesing**, ikkje OCR. Førsteverset er
kalibrert mot dei skrivne notane på side 120; alle ni skanderingane står på
trykt side 126, som brukaren lenkja til med NB-lesaren sitt `page=127`.
Kjeldeadresse, biletstorleik og klipperammer for versutsnitta ligg i JSON-fila.

Kvar takt inneheld par av staving/pause og ei liste med teikn:

- `["Tor-", ["|", "|"]]`: to åttandedelstonar på «Tor».
- `["kinn:", ["|--"]]`: éin tone på 2½ firedelar. Han blir notert som punktert
  firedel bunden til ein firedel, utan nytt anslag på den bundne tonen.
- `[null, ["|"]]`: ein åttandedelspause, ikkje ein tone utan tekst.

Tonehøgda blir henta frå grunnmelodien på same metriske plass. Nye stavingar kan
dele ein tone i fleire anslag med same tonehøgd. Ein lang tone får berre slå
saman delar av grunnmelodien dersom alle delane har **same tonehøgd**. Ulik
tonehøgd gir feil og krev ei uttrykkeleg musikalsk vurdering; programmet vel
ikkje tilfeldig mellom tonar. Dette er ei avgrensa tolking av rytmen, ikkje ein
påstand om at skandering åleine bestemmer ein songtradisjon eller alle toneval.

For dette dømet kan alle ni versa byggjast utan slike uavklarte samanslåingar.
Kvar takt blir kontrollert mot grunnmelodien, og omkvedet er felles. «Og» i vers 8
og «De» i vers 9 står som sungne opptakter og kan ikkje slåast av.

Kalibreringa avdekka feilplasserte stavingar i den tidlegare førsteversfila:
«Tor», «Falk» og «liv» skal alle ha to åttandedelstonar. Dette er retta i den
skanderingsavskrifta; den vanlege førsteversfila er ikkje endra i denne omgangen.

## Bygging og kontroll

Køyr `python3 verktoy/bygg_skandering.py` for å byggje dei tre avspelingane.
Dette steget er òg med i `python3 verktoy/bygg.py` og `--check`.
Bileteutsnitta er henta frå NB-biletet dokumentert i kjeldefila. Utdata ligg under `melodi/`, `skript/` og `stilar/` og er med i Pages-bygginga.

Køyr `python3 -m unittest testar.test_skandering` og
`node testar/skandering-nettlesar.cjs` (med HTTP-tenaren på port 8765).
`FOLKEDANS_BROWSER` kan peike til ein alternativ Chromium-binær.
Testane samanliknar førsteverset med alle grunntonane og notelengdene, avviser
uavklarte toneval, og kontrollerer tekst, markør, piano, opptakter, nedlasting,
kjeldebilete og mobil for alle ni versa.

## Samanhengande avspeling og karaoke

`karaoke_verses` lagar tidskodar for kvar staving og pause. Sideordna teikn
ligg i same staving, og framhevinga varer over begge tonane. `line_pickups`
flyttar innkomande ord til rett tekstlinje utan å endre tidspunktet deira.
Kvar strofe med omkvede varer 33 firedelar, heile visa 297 firedelar.

Den felles spelaren tek valfrie visings- og avspelingsfunksjonar ved `mount`:
`performance` byggjer heile lydtidslinja, `scorePosition` finn plassen i
førsteversnotane, og `onPosition` oppdaterer teksten frå den same lydklokka.
Vanlege avspelingssider brukar standardåtferda. Pause, tempo, spoling og
stopp går gjennom den eksisterande pianospelaren, utan ein separat lydklokke.

«Følg teksten» rullar den vanlege sida ved behov; tekstfeltet har ikkje eige
rullefelt. «Spel frå vers …» kan starte ved eit bestemt vers. Stille valfri opptakt
gjeld versa 1–7; dei sungne opptaktene i vers 8 og 9 blir tekne vare på.

## Villemann og Horpa

Avskriftene i `skandering-villemann-og-magnill.json` og `skandering-horpa.json`
er manuelt lesne frå trykte sider 78–80 og 83–86. Kjeldebilete og kontrollsummar
står i `skandering-bilete.json`. Teksten er delt i stavingar med etterfølgjande
bindestrek når ordet held fram. Kvar staving har ei liste over notelengder.

Kodane er `q` firedel, `e` åttedel, `s` sekstendel, `de` punktert åttedel,
`dq` punktert firedel, `h` halvnote og `dh` punktert halvnote.
`t` og `u` er høvesvis firedel og åttedel i ein triol (2/3 og 1/3 firedel).
Komma skil fleire tonar på same staving. `~` er pause.

`scanned_lines` set omkveda mellom dei to verselinjene, slik boka gjer.
Han kontrollerer kvar fraselengd med eksakte brøkar. `transcribe_song` avviser
ein enkel lang tone over ulike tonehøgder. Dei valfrie Eb4- og A4-notane over
pausane i Horpa blir tekne med der ein seinare tekst har sungen opptakt.
Sungne opptakter kan ikkje gjerast stille med valet for valfri opptakt.
Notelengd som held fram over ei pause i førsteversnotane, følgjer skanderinga.
Førsteversnotar for karaokevisinga blir genererte frå denne avskrifta med
bindebogar over taktstrekar og bokas linjebrot.

Horpa brukar tone II i vers 20–22, 25–27 og 33, og tone I i dei andre versa.
Dette følgjer både forklaringa på side 82 og dei uttrykkelege overskriftene
på side 85–86. Skifta skjer på same avspelingsklokke; i grunnavskrifta er tempoeininga ein
firedel for begge melodiane. Dei to notereferansane blir viste kvar for seg.

Karaokevisinga er tilgjengeleg frå songens eiga side og frå pop-up-spelaren.
Tilbakemeldingar på den redaksjonelt valde melodiversjonen ligg framleis i
den vanlege spelaren; skanderingsvisinga sender ikkje røyster som om dei
galdt den aktive MusicXML-fila.

I Villemann er `body` takt 1, takt 2 før omkvedet, opptakt til andre
verselinje, takt 5 og takt 6 før siste omkvede. I Horpa er det første
verselinje, opptakt til andre verselinje og andre verselinje. Tom opptakt
er pause; ho blir ikkje fylt med ein ny teksttone.

Standardtempo og slageining blir henta frå melodi-API-en for den første
melodien i songen ved kvar opning, med same adresse og tidsgrense som den
vanlege spelaren. Desse innstillingane styrer den felles avspelingsklokka
også etter opptaktsendring. Dersom API-en er utilgjengeleg eller gir ugyldige
innstillingar, brukar spelaren dei kontrollerte verdiane i avskrifta.

## Songdansboka: fleire songar og melodivariantar

`skandering-songdansar.py` lastar dei opphavlege avskriftene og dei nye datafilene
`skandering-nye-songdansar.json` og `skandering-meloditilpassingar.json`.
Felles versetekst kan delast mellom variantar, medan kvar variant får eiga
tidfesting og meloditilpassing. Det er 36 spelarar her, i tillegg til dei tre
opphavlege spesialspelarane.

Koden `wq` held éin tone i fem slag. `du` gir duolhalvnotar (1,5 slag i
den aktuelle 9/4-notasjonen), med to strekar og talet 2. Førslag kan delast
med hovudtonen innanfor éi staving. `extensions` kan lengje, forkorte eller
fjerne ein bestemt referansenote uttrykkeleg; kompilatoren avviser negativ
notelengd. Notemarkør og noteklikk brukar den samla tidsforskyvinga.

Dvergemøy og Ormen lange har uttrykkelege toneval for dei andre versa.
Desse er musikalske tolkingar med bevarte tonekonturar og frasefeste frå
førsteversmelodien; boka skriv berre skanderingsrytmen for desse versa.
Dei er ikkje menneskeleg gjennomlytta eller godkjende som framføringsfasit.

Køyr `python3 -m unittest testar.test_songdansar testar.test_skandering
testar.test_skandering_lange_tonar` og `node --test
testar/skandering-tidskart.test.cjs`. Nettlesarkontrollen er
`npm run test:songdansar`.

## Versvise kjeldeutsnitt

«Jamfør med skanderinga i boka» viser som standard berre det aktuelle verset.
`notar/skandering-utsnitt.json` er den redigerbare oversikta, med song-ID,
versnummer og eitt eller fleire utsnitt i leserekkjefølgje. Kvart utsnitt fører
originalfil, trykt sidetal, originalstorleik og pikselkoordinatane
`[venstre, topp, høgre, botn]`. Koordinatane gjeld det uendra originalbiletet.
`images` fører storleik og SHA-256 for alle brukte kjeldebilete.

Spelaren viser utsnittet som eit responsivt vindauge over originalbiletet.
Det gir same kjeldeutsnitt på mobil og stor skjerm utan å laste ned separate
kopiar av ei side for kvart vers. Ei eiga lenkje opnar heile kjeldesida.
Falkvord sine eksisterande versbilete er bevarte; der fører `full_source` tilbake
til originalen. Skanderingsteikn, versnummer, siste linje og luft rundt teksten
skal vere med. Utsnitta er visuelt gjennomgått i sideoversyn; kantane er òg
kontrollerte mot trykksverta i bileta.

Når eit vers held fram i neste spalte eller på neste side, skal alle delane
registrerast. Terningspelet vers 18 er eit døme. Boka skriv ikkje ut vers 7–11
av Tre små møyar; desse viser eit utsnitt av bokmerknaden med ei tydeleg
forklaring, ikkje eit oppdikta trykt vers. Felles omkvede som ikkje er trykt ved
kvart mellomvers, blir ikkje limt inn som om det stod der.

`verktoy/skanderingsutsnitt.py` koplar utsnitta til alle offentlege
skanderingsvariantar og stoppar bygginga ved manglande eller ugyldige utsnitt.
Koplinga skjer etter utrekninga av avspelingsrevisjonen: reine endringar av
utsnitt skal ikkje endre lyd, rytme, tekstmarkør, røyster eller historikk.
Nye songar må ha eigne kontrollerte utsnitt før dei kan publiserast med
skandering. Songprompten i redaksjonspanelet inneheld same krav.

Kontroll: `python3 -m unittest testar.test_skanderingsutsnitt` og
`node testar/skanderingsutsnitt-nettlesar.cjs`. Nettlesarkontrollen går gjennom
alle skanderingssidene, også melodivariantane, og opnar kvart versutsnitt.
