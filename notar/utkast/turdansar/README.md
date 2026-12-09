# Turdansboka: lokale noteutkast

Arbeidet gjeld *Norske folkedansar: turdansar* (1991), kjeldekode `NF:T`.
Det er 77 dansar i dei noverande listene. Brukaren har avklart at Langedansen,
Dansa jase, Kørsdans frå Øystre Slidre og Mass brukar lokale springarar utan
notar i boka. Dei fire skal ikkje få ein oppdikta bokmelodi.

Notetillegget på side 339–425 inneheld 127 nummererte slåttar og melodisett.
Det er ikkje eit éin-til-éin-tilhøve mellom slåttar og dansar. Rettleiinga om
slåtteval står på side 331–334; merknadene under kvar slått kan avgrense eller
endre avspelingsrekkjefølgja. Brekke-krossedansane og Polkastoppen/Stoggen har
allereie separate avspelingsvariantar av den grunn.

## Status 9. desember 2026

Alle 73 dansane med boknotar har avspeling. 46 av dei 127 nummererte
slåttane/melodisetta er manuelt avskrivne, med alle turane i Fransese,
Lanciers og Kvadrilje og separate variantar der dansen krev det.
Dette gjev 62 nye avspelingar i tillegg til den eksisterande Fandango.
Dei 81 andre alternative slåttane i notetillegget står framleis att.

## Skilje mellom kjelder

`status.json` er status for dei manuelle avskriftene og den lokale spelaren.
`avskrifter.py` er den redigerbare notekjelda. `musicxml/` og
`provelytting.json` blir bygde av henne. Dei manuelt avlesne utkastane er
kontrollerte visuelt, men er ikkje musikalsk godkjende ved lytting.

`slatter.json` registrerer alle 127 slåttenummer, utsnitt og rad-ID-ar.
`kjeldekart.json` inneheld dei 77 danseradene og den første seksjonskartlegginga.
Det detaljerte slåtteregisteret tek over for dei grove sideintervalla i
seksjonskartlegginga. Til dømes høyrer slått 45 til Firetur, sjølv om han står
på same side som starten av Sekstur-seksjonen.

`maskin/` inneheld rå maskineksportar frå Audiveris 5.11.0. Dei kan ha feil
forteikn, oktavar, taktar og repetisjonar, også når eksporten ikkje feila.
Dei er ikkje tekne med i spelaren. `maskin/status.json` tek vare på resultatet
for alle 127 oppføringane. Tre oppføringar manglar eksport etter andre forsøk:
60, 84 (Kvadrilje) og 86 (orkesterutsetjing av Polonese). Nummer 86 krev eit
medvite val av melodistemme; dei andre stemmene skal ikkje mistast ved ein
stille automatisk reduksjon.

`kjelder.json` har URL og SHA-256 for alle 87 notesidene. `notestart.json`
har utsnittsgrenser i originalbileta. `utsnitt/` er lokale, genererte notebilete.
Dei opphavlege sidene og Audiveris sine interne prosjekt ligg mellombels i
`/private/tmp/turdans-kjelder` og `/private/tmp/turdans-omr-enkelt`.

Dei kontrollerte avskriftene blir klargjorde for publisering gjennom
`verktoy/bygg_turdansar.py` og `redaksjon/data/turdansar.json`.
Den additive innlegginga i `redaksjon/lib/turdans-seed.ts` bevarer
redaksjonelle melodiversjonar, tempo, tilbakemeldingar og fjerna koplingar.
Den tidlegare publiserte Fandango-avskrifta blir brukt uendra i prøvelyttinga.
Slåttevalet på side 332 tillet henne til begge Fandango-variantane.

## Prøvelytting og kontroll

Frå `/Users/torbjorn/Documents/GitHub/folkedans`:

```sh
python3 verktoy/bygg_turdansutkast.py
python3 -m http.server 8769 --bind 127.0.0.1 --directory /private/tmp/turdansar-vising
```

Opne <http://127.0.0.1:8769/>. Oversikta viser kor mange slåttar og dansar
som faktisk er klare til lokal prøvelytting. Serveren treng ikkje vere i gang
for å halde på avskriftene. Byggjekommandoen lagar visinga på nytt.

```sh
node --experimental-strip-types --test testar/turdansutkast.test.cjs
FOLKEDANS_BROWSER='/private/tmp/fandango-browser/chrome-mac/Chromium.app/Contents/MacOS/Chromium' node testar/turdansutkast-nettlesar.cjs
```

Den siste kommandoen kan bruke ein annan installert Chromium gjennom
`FOLKEDANS_BROWSER`. Testane kontrollerer radkoplingar, repetisjonsvariantar,
temposkifte, MusicXML-lesing, noteteikning og mobilvising. Dei stadfestar ikkje
at lyden er høyrbar eller at melodiane er musikalsk godkjende.

Tempo, taktartsskifte, faste og lause forteikn, pausar og repetisjonar blir
skrivne eksplisitt. Noterte bogar, bogestrok og aksentuering blir tekne vare på
i avskriftene der dei er registrerte. At eit teikn finst i MusicXML, tyder ikkje
at spelaren tolkar alle slike teikn akustisk. Eit valt tempo innan eit intervall
i boka er merkt som innstilling for prøvelytting, ikkje som eit eksakt kjeldetal.
Manglande takttid skal aldri fyllast med oppdikta notar eller pausar.

## Henting og omstart av maskinlesinga

Kjeldefilene kan hentast på nytt og kontrollerast mot lagra sjekksummar:

```sh
python3 verktoy/hent_turdanskjelder.py
PYTHONPATH=/private/tmp/turdans-python python3 verktoy/klargjer_turdansutkast.py
```

Klargjeringa krev Pillow. Det mellombelse miljøet vart oppretta med
`python3 -m pip install --target /private/tmp/turdans-python pillow`.
Notestartane er lagra; Apple OCR treng ikkje køyrast på nytt.

Audiveris ligg mellombels i det monterte offisielle programarkivet. Med same
stiar som i denne arbeidsøkta er heile kommandoen:

```sh
python3 verktoy/les_turdansnotar.py --app /private/tmp/turdans-audiveris-mount/Audiveris.app --input /Users/torbjorn/Documents/GitHub/folkedans/notar/utkast/turdansar/omr-input --output /private/tmp/turdans-omr-enkelt --tessdata /private/tmp/turdans-tessdata --jobs 3
python3 verktoy/registrer_turdansmaskin.py
```

Kvart ferdig forsøk får `status.json` og `omr.log` i si eiga mappe.
Omstart hoppar over vellukka eksportar og prøver feila oppføringar på nytt.
`--numbers 60 84 86` avgrensar til valde slåttenummer. Etter endring av eit
allereie eksportert utsnitt må resultatmappa for akkurat det nummeret flyttast
ut av vegen før ny maskinlesing. Råeksport må framleis kontrollerast manuelt.

Prøvelyttinga byggjer berre på dei lagra manuelle avskriftene; bakgrunnskøyringa
av Audiveris er ferdig. Gjenståande notekontroll skjer ikkje automatisk etter at
arbeidsøkta er avslutta.
