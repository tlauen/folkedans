// Standardinstruksen avtalt 2. desember 2026. Innleiinga er tilpassa redaksjonsskiljet.
export const musicXmlPrompt =
  "Du skal lage ei kjeldetru MusicXML-avskrift til melodiavspeling og notevising på folkedans.net.\n\nSONG: [songnamn]\nKJELDE: [bok, utgåve og lenkje eller vedlagde bilete]\nTRYKTE SIDETAL: [sidetal]\nOMFANG: [melodivariantar og eventuelt vers med skandering]\n\nMålet er at brukaren skal kunne samanlikne notane med boka, lytte til melodien og syngje med.\n\n1. Kjelde og avlesing\n\nLes notane visuelt frå kjelda. Automatisk notetolking og OCR kan vere hjelpemiddel, men må kontrollerast mot notebiletet.\n\nRegistrer kjelde, trykt sidetal og melodivariant. Skil mellom trykt sidetal og sidenummeret i den digitale boklesaren.\n\nMarker uavklarte lesepunkt konkret. Ikkje finn på notar, pausar eller notelengder for å få ei takt til å gå opp.\n\nLag ei eiga fil for kvar melodivariant.\n\n2. Toneart og forteikn\n\nFaste forteikn skal følgje kjelda og vere oppgitte som toneartsopplysningar i MusicXML, med <key><fifths>…</fifths></key>.\n\nBruk negativt tal for b, positivt tal for kryss og 0 når kjelda ikkje har faste forteikn.\n\nBevar lause forteikn og oppløysingsteikn. Kontroller at dei får rett verknad innanfor takta.\n\nKvar note skal framleis ha korrekt faktisk tonehøgd. Innføring av faste forteikn skal ikkje transponere melodien eller endre avspelinga.\n\nIkkje gjett dur, moll eller modal toneart berre ut frå talet på forteikn.\n\n3. Rytme, bogar og repetisjonar\n\nBevar taktartar, taktartsskifte, pausar, punkteringar og triolar eller andre tuplettar.\n\nSkil mellom:\n- bindebogar: same tonehøgd blir halden utan nytt anslag;\n- fraseringsbogar: tonane blir framleis spelte som separate notar.\n\nVis enkle repetisjonar med repetisjonsteikn. Ikkje skriv ut alle dei repeterte notane på nytt. Kontroller at avspelinga tek repetisjonane rett, og at notemarkøren hoppar tilbake.\n\nOpptakter og ufullstendige sluttaktar skal ha den lengda kjelda viser. Dei skal ikkje fyllast med ekstra pausar.\n\nFermatar og ritardando skal ikkje få oppdikta, nøyaktige varigheiter.\n\n4. Opptakter\n\nSkil mellom obligatoriske og valfrie opptakter.\n\nValfrie opptakter som står i parentes, skal vere med i avskrifta og merkjast separat, slik at spelaren kan tilby:\n- stille opptakt;\n- spelt note.\n\nStille opptakt skal vere standardvalet i spelaren. Pausen skal vare like lenge som den valfrie nota.\n\nSungne opptakter som høyrer til verseteksten, skal alltid bevarast. Dei skal ikkje bli borte når brukaren vel stille valfri opptakt.\n\n5. Songtekst\n\nLegg første vers og omkvede inn som tekst til notane.\n\nFordel stavingane på dei rette notane. Bruk korrekt orddeling og bevar skrivemåten i kjelda.\n\nNår ei staving går over fleire tonar, skal ho visast som ein melisma. Ikkje gjenta stavinga ved kvart anslag.\n\nKontroller særleg tekstplassering rundt opptakter, bindebogar, triolar og repetisjonar.\n\n6. Notebilete og linjebrot\n\nBevar linjebrota frå boka der det er praktisk mogleg, slik at notane er enkle å samanlikne med kjeldebiletet.\n\nNotevisinga skal vere kompakt og leseleg. På mobil kan det kome fleire linjebrot for å unngå vassrett rulling eller eit eige rullefelt inne på sida.\n\n7. Tempo og slageining\n\nOppgi både tempo og kva noteverdi som tel som eitt slag.\n\nSkil mellom eit dokumentert tempo frå kjelda og eit førebels avspelingsforslag.\n\nKontroller om slaget er ein firedel, ein punktert firedel, ein punktert halvnote eller noko anna. Taktarten åleine er ikkje nok til å avgjere dette.\n\nDøme: 100 punkterte halvnotar per minutt svarar til 300 firedelar per minutt. Feil slageining kan gjere melodien altfor langsam.\n\nVed integrasjon på nettsida skal både førsteversspelaren og heilesongspelaren hente gjeldande standardtempo og slageining frå redaksjonspanelet.\n\n8. Skandering, dersom songen har det\n\nKalibrer skanderinga i første vers mot dei skrivne notane før du tolkar dei andre versa.\n\nSkanderinga gir rytme og fordeling av stavingar. Ho gir ikkje åleine eit eintydig svar på tonehøgdene.\n\nI skanderingssystemet i songdansboka:\n- punkt svarar til ein sekstendel;\n- loddrett strek svarar til ein åttedel;\n- vassrett strek svarar til ein firedel;\n- teikn oppå kvarandre summerer lengda av éin tone;\n- teikn side om side gir fleire tonar på same staving.\n\nKontroller triolgrupper, bogar, pausar og opptakter særskilt.\n\nEin tone kan delast i fleire anslag på same tonehøgd når skanderinga krev fleire stavingar. Samanslåing over ulike tonehøgder skal ikkje gjerast automatisk; det krev ei uttrykkeleg musikalsk vurdering.\n\nBevar omkveda på rett stad mellom verselinjene. Dersom ulike vers brukar ulike melodiar, skal fordelinga dokumenterast frå kjelda.\n\nHeilesongvisinga skal vise versa etter kvarandre og markere den sungne stavinga etter same klokke som lyden. Notane til første vers skal framleis vere tilgjengelege.\n\n9. Kontroll før levering\n\nKontroller:\n- faste og lause forteikn, inkludert oppløysingar;\n- tonehøgder, notelengder og pausar;\n- opptakter og sluttaktar;\n- bindebogar og tuplettar;\n- repetisjonar og avspelingsrekkjefølgje;\n- stavingar, melismar og omkvede;\n- tempo og slageining;\n- notevising og avspeling på både stor og liten skjerm.\n\nOpne den genererte MusicXML-fila i noteteiknaren og samanlikn henne visuelt med kjelda. Kontroller også den faktiske avspelinga.\n\nSkil mellom teknisk validering, visuell kjeldekontroll og musikalsk godkjenning ved gjennomlytting. Rapporter berre kontrollar som faktisk er utførte.\n\n10. Levering og vedlikehald\n\nLever:\n- MusicXML-fil for kvar melodivariant;\n- kjeldereferansar;\n- kort oversikt over forteikn, opptakter, repetisjonar og tempoeining;\n- konkrete uavklarte punkt;\n- kva som er kontrollert og testa.\n\nVed arbeid i folkedans-prosjektet skal kjeldedata og byggjeskript oppdaterast, slik at filene kan genererast på nytt. Genererte filer skal ikkje vere einaste stad ei retting blir gjort.\n\nBevar redaksjonelle rettingar, standardtempo, tidlegare versjonar og tilbakemeldingar.\n\nEi ny MusicXML-fil må kontrollerast mot skanderinga før ho blir brukt i heilesongspelaren. Ei retting i førsteversmelodien er ikkje automatisk ei godkjend retting av alle versa.\n\nFølg publiseringsomfanget brukaren har gitt.";

// Slåttar krev eigne opplysningar om danseform, frasering og musikalsk uttrykk.
export const tuneMusicXmlPrompt = `Du skal lage ei kjeldetru MusicXML-avskrift av ein slått til notevising og avspeling på folkedans.net.

SLÅTT: [namn og eventuell variant]
DANSETYPE: [turdans, runddans, bygdedans eller 1900-talsdans]
KNYTING TIL DANSELISTA: [dans/oppføring og eventuell ID]
KJELDE: [bok, utgåve, oppskrivar/utøvar der dette er oppgjeve, lenkje eller vedlagde bilete]
TRYKTE SIDETAL: [sidetal; skil frå digitalt bildenummer]
OMFANG: [heile slåtten, bestemte vek eller fleire delar]
BRUK: [kjeldeavskrift, øvingsavspeling eller avtalt dansefølgje]
INSTRUMENT I AVSPELINGA: [fele som utgangspunkt for slåttar, eller piano]

Målet er ei etterprøvbar avskrift som tek vare på både melodien og uttrykket i kjelda. Ein feleklang åleine gir ikkje tradisjonell spelestil. Ikkje legg til skandering eller songtekst dersom oppdraget ikkje omfattar det.

1. Les kjelda og synleggjer uvisse

Les notane visuelt, også tekst før og etter notebiletet og relevante danseforklaringar. OCR og automatisk notetolking må kontrollerast mot originalen. Ikkje finn på manglande notar, aksentar eller tempo. Oppgi uklare teikn med takt og note, og be om betre bilete når dette hindrar sikker avlesing. Hald ulike kjelder og variantar frå kvarandre.

2. Tonehøgd, takt og rytme

Bevar toneart, faste og lause forteikn, oktav, taktartar, taktbyte, noteverdiar, punkteringar, pausar, triolar og andre tuplettar. Tonehøgda i pitch må samsvare med forteikna; eit notert forteikn er ikkje nok i seg sjølv. Bevar opptakt og ufullstendige sluttakter utan å fylle dei med oppdikta pausar. Skil bindebogar mellom like tonar frå frase- og strøkbogar. Ikkje transponer utan avtale.

3. Form, repetisjonar og dans

Bevar vek, repetisjonsteikn, første- og andregongsendingar, segno, coda, Fine og skriftlege tilvisingar der dei finst. Beskriv den faktiske spelefølgja, til dømes AABB, og kor mange taktar kvart vek har. Kontroller at opptakt og endingar fungerer ved repetisjon. Ikkje erstatt kjeldeforma med eit vanleg skjema på eiga hand.

Knyt musikkdelane til turar, figurar og steg berre når kjelda dokumenterer sambandet. Skil mellom det som står i notane og ei avtalt øvingsrekkjefølgje. Ekstra oppteljing eller innleiing skal ikkje førast som originale taktar. For Fandango frå Austlandet må til dømes ein eventuell overgang mellom bytomfot/gåsteg og vals undersøkjast i kjelda, med rett taktart og tempo for kvar del.

4. Tempo og temposkifte

Ta med ordrette tempo- og karakterindikasjonar, metronomtal, kva noteverdi pulsen gjeld og eventuelle punkteringar. Bruk metronome med beat-unit, beat-unit-dot og per-minute for ein dokumentert metronomindikasjon. Dersom sound tempo blir brukt, er talet i firedelar per minutt: punktert halvnote = 56 svarar til firedel = 168. Vist puls og avspeling må stemme overeins.

Bevar tempoendringar og kvar dei skjer, også overgangen mellom ulike dansedelar. Ta med ritardando, accelerando, a tempo, fermatar og andre instruksar utan å dikte opp nøyaktige tidskurver eller fermatelengder. Manglar kjelda metronomtal, merk eit eventuelt avspelingstempo som redaksjonelt framlegg, med grunngjeving. Det skal ikkje sjå ut som ei opplysning frå boka. Ikkje forveksle taktslag, taktar per minutt og firedelar per minutt.

5. Aksentuering og dansekarakter

Registrer kvart uttrykkeleg aksentteikn på rett note, også inne i bogar, ved synkopar og i opptaktar. Bruk semantiske MusicXML-teikn, til dømes accent og strong-accent under notations/articulations, framfor berre eit tekstsymbol. Skil mellom notert aksent, metrisk tyngde, dynamikk og agogikk (trykk gjennom tidsbruk). Ein aksent skal ikkje automatisk endre noteverdien.

Ikkje legg inn mekanisk trykk på første slag i alle taktar eller lag eit aksentmønster ut frå dansenamnet åleine. Dersom eit supplerande framlegg til danseaksentuering er bestilt, lever det som ei tydeleg merkt redaksjonell tolking, med grunnlag og uvisse, skilt frå kjeldeavskrifta. Ikkje kall eit fast swingforhold, jamn tredelt takt eller tilfeldig menneskeleggjering autentisk springar-, gangar- eller polsrytme.

6. Artikulasjon, bogar og strøk

Bevar staccato, tenuto, andre artikulasjonsteikn, frasebogar, strøkbogar og dokumenterte opp- og nedstrøk. Bruk dei tilsvarande MusicXML-elementa; opp- og nedstrøk høyrer til technical. Skil uttrykk som påverkar ansats, klanglengd, styrke og frasering. Ikkje legg til strøk, fingersetjing, dobbeltgrep, bordunar eller akkompagnement utan kjelde eller uttrykkeleg bestilling. Fleire stemmer må ikkje stillteiande slåast saman til éi.

7. Dynamikk, ornament og lokal spelestil

Bevar dokumenterte dynamikkteikn, crescendo, diminuendo, ornament, trillar, mordentar, forslag og etterslag. Knytt dei til rett note og tidsstad. Bevar grace-notar utan å telje dei som ordinære taktverdiar. Oppgi der framføringsmåten er uklar. Ikkje skriv ut eit ornament som ein bestemt tonesekvens eller legg inn ekstra tonar og skeivrytme utan grunnlag. Notasjon og syntetisk avspeling kan ikkje åleine dokumentere tradisjonell framføring.

8. MusicXML og nettsidespelaren

Lever ein komplett, gyldig MusicXML-fil med musikalske teikn som strukturerte data der standarden har eigne element. Bevar ei fullstendig kjeldeavskrift som originalfil. Undersøk kva den aktuelle importen, notevisinga og spelaren faktisk støttar; dei kan ha ulike avgrensingar. Ikkje lov at aksentar, dynamikk, strøk, ornament, temposkifte eller avansert repetisjonsform blir gjengjevne før dette er prøvd.

Viss nettsida krev ei enklare fil eller separate delar, lever dette i tillegg, med ei konkret liste over tap og tilpassingar. Ikkje fjern uttrykk eller endre rytme stillteiande for å få fila gjennom importen. Bevar kjeldeoriginalen. Eit framlegg om teknisk støtte skal skiljast frå funksjonalitet som alt finst. Fele og piano skal bruke same kontrollerte tone- og rytmegrunnlag.

9. Kontroll mot kjelde, notevising og lyd

Kontroller kvar takt mot kjelda: tonehøgder, forteikn, varigheiter, opptakt, bogar, aksentar, ornament og tekstinstruksar. Valider XML-struktur og taktvarigheiter med omsyn til opptakt, tuplettar og grace-notar. Kontroller både notebiletet og heile den utvida spelefølgja, også alle endingar og overgangar.

Prøvelytt med vald instrumentklang: rett puls, ansatsar, aksentar, pausar, frasering og tempoovergangar. Kontroller at noterte uttrykk faktisk blir høyrde der støtte er venta. Oppgi tydeleg det som berre er syntaktisk kontrollert eller ikkje er lytta til. For vurdering av dansetempo og tradisjonell spelestil trengst òg menneskeleg musikalsk vurdering; KI-generering er ikkje ei godkjenning.

10. Levering og etterprøving

Lever MusicXML-originalen, eventuelle nettutgåver/delar og ei kort oversikt over kjelde, trykte sider, variant, danseoppføring, form, tempo med pulseining og instrumentval. Registrer faktisk genereringsdato og kva KI-agent/modell som blei brukt, så langt dette er kjent; ikkje gjett modellnamn eller dato. Hald kjeldeopplysningar, redaksjonelle tolkingar og tekniske tilpassingar tydeleg frå kvarandre.

List konkrete uvisser, avvik, teikn som importen eventuelt mistar, og kontrollar som er utførte. Oppgi om lytting og samanlikning med kjelda er gjennomført. Ikkje overskriv eksisterande redaksjonelle rettingar, godkjende versjonar eller tilbakemeldingar. Følg avtalt omfang for lagring og publisering.`;
