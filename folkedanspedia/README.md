# Folkedanspedia

Avgrensa testområde frå Penpot-utkastet «Dansen i sentrum». Publisert på
`/folkedanspedia/`, med `noindex`. Framsida til folkedans.net er uendra.

Roland har ei eiga danseside. Dei andre korta lenkjer til dagens melodisider.
NF:S-teksten er henta frå den kontrollerte skanderingsfila i
`melodi/roland-og-magnus-kongjen/heile-songen/vers.json`. Syng-med-sida bruker
same data og same avspelar som den offentlege skanderingssida. Attributtet
`data-source` på skriptet vel datafila; standardåtferda er uendra.

Kjeldestoff er manuelt lese frå NF:S (1985), s. 157–160 og ND, 4. utgåve
(1923), s. 127–130. ND viser eit merka tekstutdrag, ikkje heile visa.
Forklaringar er attgjevne eller varsamt forkorta, bakgrunn er attfortald.
HID er registrert, men ikkje gjennomgått. Kjeldelenkjer står på dansesida.

Fordi det er ein prototype, er fleire opplysningar lagra direkte i HTML.
Dette er ikkje ei ny permanent datamodell eller redaksjonell samanslåing av
registeroppføringane. ND-melodien er ikkje transkribert eller erstatta med NF:S.

Roland er manuelt kopla til Balladearkivet gjennom balladetype TSB E029.
Arkivdelen høyrer til dansen, på tvers av bokvalet. Talet på oppskrifter og
utvalde døme er kontrollerte mot `ballade/sok-titlar.json` og
`ballade/sok-oppskrifter.json`. Nye dansesider bør få ei kontrollert kopling
til balladetype, ikkje automatisk samankopling berre etter liknande titlar.
Arkivoppskriftene held på sine eigne tekstar og kjeldeopplysningar.

Den godkjende varme kortstilen er rulla ut: berre dansenamn og ein av dei
seks hovudtypane er synleg på kortet. Standardillustrasjonar har dansetype
midtstilt med eit mjukt skuggeslør; bilete frå registrert film har prioritet.
Biletkreditering står utanfor korta. Framsida held på dei seks eksisterande
songdøma. Alle seks standardbileta er lagra for vidare utviding av utvalet.

Roland-sida følgjer namn → film → instruksjon → songtekst → resten.
Innspelingar ligg ved «Lytt og øv». Filmspelaren blir lasta etter eit trykk;
utan JavaScript opnar den same lenkja filmen på filmtenesta.
`video-player.mjs` støttar registrerte YouTube- og Vimeo-lenkjer.

Songtekst bruker no systemfont i 18 px. Lange songar får to kolonner etter
«Vis alle» på breie skjermar, med heile vers samla. Omkvedet i Roland er delt på
fire linjer. Ordforklaringar kan opnast ved ordet; samla ordforklaringar ligg
rett etter teksten. NF:S og ND held fram med eigne ordlister og tekstar.

`/roland-og-magnus-kongjen/syng-med/` er ei samla melodiside: første vers som
standard og eit val for heile songen med skandering. Same val blir lagt til på
andre melodisider der skandering er registrert. Modusbyte stoppar den andre
avspelinga. Dei gamle heilesongadressene fungerer framleis.

Avspelaren har fri innskriving av tempo innanfor det eksisterande intervallet
40–160 slag/min. Runde knappar står som `−5 − [tempo] + +5`. Instrument,
lydstyrke, gjentaking og opptakt ligg under Innstillingar.
