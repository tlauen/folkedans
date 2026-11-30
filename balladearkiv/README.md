# Lokalt balladearkiv

For opphav, modernisering, søk og vedlikehald av dei moderne sidene, sjå
[README-en for Balladearkivet](../ballade/README.md). Denne fila gjeld kjeldemappa
og den historiske nettkopien.

Alt kjeldearbeid ligg no i `folkedans/balladearkiv/`. Inngangssida på nett ligg i `../ballade/index.html`, og arkivsidene i `../ballade/arkiv/`.

Nettsida blir no bygd frå den tilsendte mappa `balladearkivet/`. Nedlasting og teljing frå Wayback er stansa.

## Opne nettsida

Dobbeltklikk `Opne-balladearkivet.command`, eller opne `../ballade/arkiv/index.html` i nettlesaren. Balladetekstar, fotnotar, register og tilgjengelege bilete fungerer lokalt utan internett. Eksterne lenkjer krev internett.

## Kjelde og bygging

`balladearkivet/` er den urørte kjelda: 9 091 filer, inkludert 9 081 HTML-sider. `../ballade/arkiv/` er den publiserbare, genererte kopien med relative lenkjer, UTF-8 og reparasjon av to feilforma logo-lenkjer i registra.

For å byggje kopien på nytt:

```sh
python3 bygg_lokalt.py
```

Byggjeskriptet erstattar berre ei tidlegare lokalutgåve som har markørfila `.bygd-fra-lokalarkiv`. Kjeldemappa blir ikkje endra.

`lokal-kontroll.json` viser kontroll av lokale lenkjer og kva støttefiler som manglar i den tilsendte kjelda. Manglande støttefiler blir ikkje lasta ned automatisk. Kontrollen sjekkar filadresser, ikkje alle interne bokmerke eller historiske skriptfunksjonar.

## Tidlegare Wayback-arbeid

`nettstad/` er den tidlegare lokale bygginga, bevart ved flyttinga. `nettstad-wayback/`, `originalar/`, `status.json`, `kontroll.json` og `teljing/` er bevarte frå den tidlegare nedlastinga. Desse statusfilene gjeld ikkje den nye lokale kopien. `hent.py`, `tel_filer.py` og `Hald-fram-nedlastinga.command` er gamle hjelpeverktøy; dei trengst ikkje når me bruker den tilsendte kjelda.
