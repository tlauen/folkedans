# Norske dansevisur – arbeidsregister

Arbeidet gjeld dei 68 songradene med kjeldekode `ND` i songdanslista.
Sidetala samsvarar med **fjerde utgåva frå 1923**, ikkje førsteutgåva frå
1913 eller tredjeutgåva frå 1920 som den gamle kjeldelenkja peika til.

Kjelde: Hulda Garborg, *Norske dansevisur*, Aschehoug, Kristiania, 1923.
Nasjonalbiblioteket: <https://www.nb.no/items/fbaf04438dfe2aa363a48836dc604291>.
URN: `URN:NBN:no-nb_digibok_2011092708168`.
Trykt sidetal + 4 gjev suffikset i NB sin biletresolver. IIIF-registeret
har dessutan to omslagsblad før desse nummererte bileta.

`kjeldekart.json` koplar alle 68 stabile rad-ID-ar til trykt side og
biletsekvens. Tittellikskap med andre bøker er ikkje grunnlag for å gjenbruke
ein melodivariant utan kontroll mot notane i denne utgåva.
`kjelder.json` registrerer URL og SHA-256 for bokbileta og OCR-kjeldene.
Originalbilete, ALTO og søkbar sidetekst ligg i `/private/tmp/dansevisur-kjelder`.

Hent eller kontroller lokale kjelder frå rotmappa i prosjektet:

```sh
python3 verktoy/klargjer_dansevisur.py
```

Arbeidsregisteret skil mellom avskrifter som ventar på kjeldekontroll,
meloditilvisingar i boka og kontrollerte avskrifter. Maskinlesne notar skal
ikkje publiserast før dei er kontrollerte mot originalen. Ein noteavspeling
til same song i Semb si bok er ikkje automatisk den same bokvarianten.

## Status 9. desember 2026

Alle 168 trykte sider er henta med originalbilete og OCR. Dei 68 radene er
fordelte i 57 oppføringar med eigne notar, fem med meloditilvising til notar
andre stader i boka og seks utan notar til den aktuelle tonen i boka.
Dei seks siste ventar på brukaren sitt val om eventuelle andre kjelder.

61 avskrifter dekkjer 61 av dei 68 oppføringane i lista, med alle fire
melodiane til «Draumkvædet» og to versdøme til «So tente eg meg».
«Harald kongen og Heming unge» ventar på rytmekontroll; spørsmålet om dei
seks oppføringane utan boknotar er enno ikkje avklart. Brukaren har godkjent at dei 61 avskriftene blir publiserte, medan dei sju
uavklarte oppføringane blir utelatne. Publiseringsutvalet ligg i
`redaksjon/data/dansevisur.json`. Visuell og teknisk kontroll er ikkje ei
menneskeleg gjennomlytting. `status.json` og
`provelytting.json` blir oppdaterte ved kvar bygging.

```sh
PYTHONPATH=/private/tmp/turdans-python python3 verktoy/bygg_dansevisurutkast.py
python3 -m http.server 8770 --bind 127.0.0.1 --directory /private/tmp/dansevisur-vising
```

Opne <http://127.0.0.1:8770/>. `PYTHONPATH` kan utelatast der Pillow er installert.
Avskriftene og arbeidsstatusen ligg i prosjektet; serveren treng ikkje køyre
for at dei skal bli tekne vare på. Kjeldene i `/private/tmp` kan hentast på nytt
med klargjeringskommandoen. Han bevarer manuell status og kontrollerer lagra
sjekksummar før han skriv kjelderegisteret.

Førebelse maskinresultat ligg i `/private/tmp/dansevisur-omr`, med logg og
omstartstatus per side. Dei blir ikkje lasta inn i spelaren. `avskrifter.py`
er den einaste notekjelda til den lokale prøvelyttinga.
