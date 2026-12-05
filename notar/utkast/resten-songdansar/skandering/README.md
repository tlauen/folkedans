# Lokal skanderingsavspeling

Ikkje publisert. Opne <http://127.0.0.1:8766/skandering.html> medan den lokale tenaren køyrer. Oversikta er også lenkt frå hovudsida for songdansutkasta.

Alle **277 versa i 12 songar** er avskrivne og kalibrerte. Det er **14 spelarar**: Haugebonden har Songdans og Stordans, og Knut liten og Sylvelin har Dansemåte I og II. Dei to ekstra variantane gir 331 vers i dei tekniske kontrollane; det er ikkje 331 ulike vers.

- Liten Lavrans: 21 vers.
- Haugebonden: 19 vers, begge variantar.
- Agnusdei: 9 vers.
- Knut liten og Sylvelin: 35 vers, begge variantar.
- Terningspelet: 22 vers.
- Bendik og Årolilja: 30 vers.
- Stigelin: 8 vers.
- Heming og Harald kongjen: 31 vers.
- Roland og Magnus kongjen: 28 vers.
- Iddane Hermund: 49 vers.
- Frånarormen og Islandsgalten: 15 vers.
- Mass og Lasse: 10 vers.

Den trettande songen, **Herekall lever fredlaus**, har 24 vers på sidene 128–130. Han er halden utanfor avspelinga fordi eit lite teikn før F4 på «han» i trykt takt 9 framleis er uavklart. Vi har ikkje lagt til ein gjetta forsiringstone. Dette er same konkrete kjeldeavvik som i førsteversutkastet. `uavklart.json` fører statusen.

## Arbeidskjelder

`avskrifter.py` er den manuelle avskrifta av stavingar og skanderingsteikn. Kvar staving har uttrykkelege rytmeverdiar. Faste mellomsleng og omkvede er med i alle versa, også når boka berre skriv dei ut ved første og siste vers. Førsteverset og faste omkvede kjem frå dei avlesne grunnmelodiane; seinare vers har eiga skandering. Ei manglande opptaktsstaving har ein synleg, stille opptaktsplass. Trykte pausar er skrivne inn; bygginga fyller ikkje ut rytme eller taktar automatisk.

`<song-id>.json` inneheld arbeidskjelda, tidsfesta stavingar og heile avspelingstidslinja. `status.json` listar alle variantane med versnummer og lokale adresser. `kjelder.json` fører alle brukte sider med NB-adresse og SHA-256. Ved kvart vers i spelaren kan ein opne den tilhøyrande originalsida. Originalnotane er også tilgjengelege ved noteteikninga.

Nokre songar har eigne, dokumenterte melodiske tilpassingar:

- Stigelin: haldetonane i vers 2, 3 og 6 er registrerte særskilt. Opplysningane på side 149 forklarer at første tonen somme stader skal haldast i staden for sløyfa. G-alternativet som ikkje er knytt til bestemte vers, er ikkje fordelt ved gissing.
- Iddane Hermund, vers 9: den trykte åttandedelen på «Gud» held D4 i staden for D4–E4-sløyfa i førsteverset. Dette tonevalet er registrert til musikalsk ettersyn.
- Bendik og Årolilja, vers 20: boka har halvnotar på både «drøy-» og «re». Den siste tonen er eitt slag lengre enn i førsteverset. Verset varer derfor 45 slag, medan dei andre varer 44.
- Iddane Hermund, vers 42: firedelen på «sat» er eit halvt slag lengre enn åttandedelen på same A4 i førsteverset. Dei påfølgjande tonane blir flytta tilsvarande; verset varer 20,5 slag i staden for 20.
- Knut liten og Sylvelin II: den skrivne bindebogen i slutten gir ein lang haldetone, utan nytt anslag. Tilsvarande bindebogar i dei andre songane er også bevarte.

Lengingane er avlesne frå boka og oppgitt i `extensions`, med ein konkret note og grunngjeving. Notemarkøren held seg på den lengde tonen og følgjer den justerte tidsplasseringa vidare. Andre stader avviser bygginga stavingar som kryssar ulike referansetonar utan eit uttrykkeleg toneval.

## Bygging og kontroll

Køyr frå repo-rota, etter bygginga av førsteversutkasta:

```sh
/private/tmp/folkedans-bok-venv/bin/python verktoy/bygg_songdansskandering.py
/private/tmp/folkedans-bok-venv/bin/python verktoy/kontroller_songdansskandering.py
CHROMIUM_EXECUTABLE=/private/tmp/fandango-browser/chrome-mac/Chromium.app/Contents/MacOS/Chromium node notar/utkast/resten-songdansar/skandering/kontroller-nettlesar.cjs
```

Venv- og Chromium-stiane er lokale for denne økta. Dei kan bytast med ein Python med Pillow og ein installert Chromium. Førehandsvisinga kan byggjast på nytt frå dei lagra kjeldene utan nettilgang. Køyr skanderingsbygginga etter `bygg_songdansutkast.py`, sidan begge skriv den lokale førehandsvisinga.

Kontrollane omfattar alle 14 variantar og 331 vers: kontinuerleg tekst og lyd, førsteverset mot grunnmelodien, bindebogar utan nye anslag, stille/lydande valfrie opptakter, versknappar, notemarkør i kvart vers, rytmiske lengingar, originale kjeldebilete, avspelingsstart og mobilbreidde. Slutten av dei to songane med lengingar er også prøvd. Nettlesarbilete ligg under `/private/tmp/songdans-skandering/nettlesar/`.

Dette er tekniske kontrollar og visuell avlesing, ikkje menneskeleg gjennomlytting eller musikalsk godkjenning. Tempoa er avspelingsforslag. Prøvelytt og jamfør særleg dei registrerte haldetonane og lengingane før publisering.

Spelarane brukar ein lokal kopi av den eksisterande skanderingsspelaren. Redaksjonsoppslag og tilbakemelding er slått av i førehandsvisinga. Ingen offentlege sider, databasar, historikk eller tempoval er endra.
