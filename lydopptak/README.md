# Sikra lydopptak

Desse MP3-filene er uendra kopiar av dei offentlege balladeopptaka frå
[Folkemusikkarkivet i Telemark](https://folkemusikkarkivet.net/telemark/index.php/ballader/).
Kjeldearkivet opplyser at opptaka på denne sida har falle i det fri. Arkivet
blir kreditert ved kvart opptak på folkedans.net. Ingen ny lisens for
originalopptaka blir hevda av dette prosjektet.

Manifestet i `redaksjon/data/lydopptak.json` dokumenterer originaladresser,
oppføringar i kjelda, nedlastingsdatoar, filstorleikar og SHA-256-kontrollsummar.
Filnamna er stabile identitetar avleidde av originaladressa, ikkje redigerte
balladetitlar. Nedlastingsskriptet `verktoy/hent_telemark_lyd.py` kan kontrollere
og komplettere samlinga. Seinare redaksjonelle koplingar ligg i databasen og
endrar ikkje desse originalfilene eller kjeldemanifestet.

Filene blir ikkje kopierte inn i GitHub Pages-utgåva. Spelarane brukar GitHub
si råfilteneste og hentar ikkje lyd før brukaren startar avspeling. Den globale
av-brytaren skjuler integrasjonen, men slettar ikkje desse offentlege råfilene.

## Norsk folkemusikksamling / Nasjonalbiblioteket

`norsk-folkemusikksamling/` inneheld 11 uendra MP4-kopiar valde av redaktøren.
Dei er kopla til åtte balladetypar, ikkje bestemte tekstoppskrifter.
`redaksjon/data/nfm-lydopptak.json` dokumenterer koplingane, originalfilnamna,
filstorleikane og SHA-256. Ukjend opptaksstad og manglande kjeldelenkjer er
ikkje fylte ut. Krediteringa er «Norsk folkemusikksamling / Nasjonalbiblioteket».
Dette manifestet hevdar ingen lisens eller status som falle i det fri.

Desse 11 filene blir kopierte til Pages-utgåva og spelte derifrå. Den lokale
originalmappa `ballade/Norsk folkemusikkarkiv  - vokal/` er ignorert av Git,
bygginga og Pages-pakkinga. Dei andre opptaka blir ikkje tekne med.

Ved utrulling må både nettfilene og redaksjonsappen oppdaterast. Køyr den
vanlege `npm run migrate` i redaksjonsappen for å importere dei nye opptaka
og oppdatere TSB-valideringa. Eksisterande redaksjonelle vurderingar blir
bevarte. Den globale lydbrytaren og individuell deaktivering gjeld òg her.
