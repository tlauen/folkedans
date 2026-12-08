# Folkedanspedia

Avgrensa testområde frå Penpot-utkastet «Dansen i sentrum». Publisert på
`/folkedanspedia/`, med `noindex`. Framsida til folkedans.net er uendra.

Roland og Seksmannsril har eigne dansesider. Dei andre korta lenkjer til dagens melodisider.
NF:S-teksten på dansesida er ordrett avskriven frå PDF-en levert av
Noregs Ungdomslag (s. 157–160). Originalsidene ligg under Kjelder.
Syng-med-sida bruker skanderingsfila i
`melodi/roland-og-magnus-kongjen/heile-songen/vers.json` og
same avspelar som den offentlege skanderingssida. Attributtet
`data-source` på skriptet vel datafila; standardåtferda er uendra.

Kjeldestoff er manuelt lese frå NF:S (1985), s. 157–160 og ND, 4. utgåve
(1923), s. 127–130. ND viser eit merka tekstutdrag, ikkje heile visa.
NF:S-ordforklaringar, opplysningar og dansemåte er avskrivne utan omskriving.
Skanderingsmerka er bevarte i originalbileta; den vanlege songteksten
har samanhengande ord og originale verselinjer. ND-teksten er uendra.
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
songdøma og har fått turdansdømet Seksmannsril. Alle seks standardbileta er lagra for vidare utviding av utvalet.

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

Seksmannsril frå Asker er turdansdømet på `/folkedanspedia/seksmannsril-fra-asker/`.
Instruksjon og opplysningar er ordrett avskrivne frå brukarens PDF av NF:T
(1991), s. 145–147 (NB: 2007111904027). Berre den nedste delen av s. 145
gjeld Seksmannsril; teksten over høyrer til førre dans. Notar og illustrasjon
er utsnitt frå same PDF. Folkepedia-tillegga er samla for seg. GIF s. 39 og
DDDM s. 108 er registrerte med kjeldelenkjer, men er ikkje gjennomgått.
Filmminiatyren er henta uendra frå Vimeo sin oEmbed-respons for 244389163.

Original-PDF-ar, sidebilete, noteutsnitt og kontrollerte avskrifter for begge
dansane ligg i `kjelder/`. Ingen av originaltekstane er moderniserte eller
historisk korrigerte. Bileta viser også original typografi og skandering.

Felles modular for songdans og turdans følgjer no Penpot «Folkedans.net ·
Designsystem» (06–07) og «Folkedanspedia · Film først», kontrollerte
8. desember 2026: same `.source-row`, `.player-box`, `.reading-grid` og
`.archive-connection`. Bokprosa har maks 75 teikn i breidda. Roland-notane
ligg under originalsidene i Kjelder, utan eiga noteflate på hovudsida.

Seksmannsril har ei melodiside på `seksmannsril-fra-asker/spel/`, med den
vanlege notespelaren. Den visuelle avskrifta av s. 145 ligg i
`kjelder/seksmannsril-notar.json`; `verktoy/bygg_seksmannsril_notar.py` byggjer
MusicXML og eit lokalt prøvelyttingsregister. Køyr frå rotmappa med
`python3 verktoy/bygg_seksmannsril_notar.py`. Opptakten er to sekstandelar,
A-veket har første og andre avslutning, og begge åttetaktsveka blir gjentekne.
Tempoet startar på 108 firedelar/min innanfor bokintervallet 96–120.
Avskrifta omfattar tonehøgder, rytme og fraseringsbogar. Ho legg ikkje til
perkusjon for appellane. Test: `node --test testar/seksmannsril.test.cjs`.
Det offentlege melodiregisteret og redaksjonsdatabasen er ikkje endra.

Klara Semb-arkivet er kopla til Seksmannsril med katalogtreffa
NSFF/KS/D/122, /123 og /128. Dette er namnetreff, ikkje stadfesta identitet
med Asker-forma eller slåtten frå boka. Nettilgangen og kontrollstatusen står
ved lenkjene. Ingen av dei generelle Færøydans-kjeldene er kopla til Roland.
