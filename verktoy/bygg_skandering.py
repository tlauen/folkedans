"""Kjeldekontrollert skandering og samanhengande avspeling. Ingen automatisk bilettolking.

Skandering gir rytme og stavingar. Tonehøgda blir henta frå same taktplass i
førsteversmelodien. Ei ny staving kan dele ein tone; samanslåing blir berre
teken automatisk når alle grunntonane har same tonehøgd. Andre tilfelle blir
avviste og må få ei uttrykkeleg musikalsk vurdering.
"""
import copy
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import shutil
import xml.etree.ElementTree as ET

from bygg_melodiar import musicxml, book_breaks

ROOT = Path(__file__).resolve().parents[1]


def scan_measure(template, scanned, values):
    """Omset manuelt avlesne teikn til tonar, utan å gjette toneendringar."""
    spans, position = [], Fraction(0)
    for pitch, length in template:
        end = position + Fraction(str(length))
        spans.append((position, end, pitch))
        position = end
    expected = position
    notes, lyrics, position = [], [], Fraction(0)
    for syllable, signs in scanned:
        if not signs or (syllable is not None and not isinstance(syllable, str)):
            raise ValueError('Kvar staving eller pause må ha skanderingsteikn')
        for index, sign in enumerate(signs):
            if sign not in values:
                raise ValueError(f'Ukjent skanderingsteikn: {sign}')
            duration = Fraction(str(values[sign]))
            if duration <= 0:
                raise ValueError('Skandering må ha positiv notelengd')
            end = position + duration
            pitches = {pitch for start, stop, pitch in spans if start < end and stop > position}
            if end > expected or not pitches:
                raise ValueError('Skanderinga går utanfor takta')
            if syllable is None:
                pitch = None
            elif len(pitches) != 1 or None in pitches:
                raise ValueError(f'Uavklart toneval for {syllable!r} ved {position}: {pitches}')
            else:
                pitch = pitches.pop()
            notes.append([pitch, float(duration)])
            lyrics.append(syllable if index == 0 else None)
            position = end
    if position != expected:
        raise ValueError(f'Skanderinga fyller {position}, meloditakta har {expected}')
    return notes, lyrics


def verse_track(base, verse, source):
    if base.get('ties') or base.get('play_order'):
        raise ValueError('Prøven krev ein grunntone utan bindebogar eller repetisjonar')
    scanned = verse['measures'] + source['chorus']
    if len(scanned) != len(base['measures']):
        raise ValueError('Skanderinga og melodien har ulikt tal på taktar')
    track = copy.deepcopy(base)
    track.pop('phrases', None)
    track['id'] = f"falkvord-skandering-vers-{verse['number']}"
    track['title'] = f"Falkvord Lommannsson – vers {verse['number']}"
    track['measures'], track['lyrics'] = [], []
    for index, (template, signs) in enumerate(zip(base['measures'], scanned)):
        try:
            notes, lyrics = scan_measure(template, signs, source['symbol_values'])
        except ValueError as error:
            raise ValueError(f"Vers {verse['number']}, takt {index + 1}: {error}") from error
        # 2½ quarter notes is one scanned tone, written as tied dotted-quarter + quarter.
        written, words = [], []
        for note, word in zip(notes, lyrics):
            pitch, duration = note
            if duration == 2.5:
                start = len(written)
                written.extend([[pitch, 1.5], [pitch, 1]])
                words.extend([word, None])
                if pitch is not None:
                    track.setdefault('ties', []).append({'from': [index, start], 'to': [index, start + 1]})
            else:
                written.append(note)
                words.append(word)
        track['measures'].append(written)
        track['lyrics'].append(words)
    xml = musicxml(track)
    if verse.get('pickup'):
        score = ET.fromstring(xml)
        pickup = score.find('.//measure/note')
        lyric = ET.SubElement(pickup, 'lyric', number='1')
        ET.SubElement(lyric, 'syllabic').text = 'single'
        ET.SubElement(lyric, 'text').text = verse['pickup']
        ET.indent(score)
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(score, encoding='unicode') + '\n'
    return track, xml


def karaoke_verses(base, source):
    """Tidskod kvar avlesen staving, og bevar linjedelinga frå boka."""
    result, verse_start = [], Fraction(0)
    verse_duration = sum(Fraction(str(n[1])) for m in base['measures'] for n in m) + Fraction('.5')
    for verse in source['verses']:
        lines = [{'chorus': index == 4, 'tokens': []} for index in range(5)]
        if verse.get('pickup'):
            lines[0]['tokens'].append(dict(kind='syllable', text=verse['pickup'], signs=['|'], start=float(verse_start), end=float(verse_start + Fraction('.5'))))
            lines[0]['tokens'].append(dict(kind='bar', start=float(verse_start + Fraction('.5'))))
        position = verse_start + Fraction('.5')
        for index, measure in enumerate(verse['measures'] + source['chorus']):
            line = index // 2 if index < 8 else 4
            for token_index, (text, signs) in enumerate(measure):
                token_line = line
                if index + 1 in verse.get('line_pickups', []) and token_index == len(measure) - 1:
                    token_line += 1
                duration = sum(Fraction(str(source['symbol_values'][sign])) for sign in signs)
                lines[token_line]['tokens'].append(dict(kind='pause' if text is None else 'syllable', text=text, signs=signs, start=float(position), end=float(position + duration)))
                position += duration
            lines[token_line]['tokens'].append(dict(kind='bar', start=float(position)))
        if position != verse_start + verse_duration:
            raise ValueError(f"Vers {verse['number']} har feil samla lengd")
        result.append(dict(number=verse['number'], start=float(verse_start), duration=float(verse_duration), optional_pickup=not bool(verse.get('pickup')), lines=lines))
        verse_start = position
    return dict(duration=float(verse_start), verses=result)


# Abbreviations in the hand transcription. Fractions keep triplets exact.
DURATIONS = {'q': Fraction(1), 'e': Fraction(1, 2), 's': Fraction(1, 4),
             'de': Fraction(3, 4), 'dq': Fraction(3, 2), 'h': Fraction(2),
             'dh': Fraction(3), 't': Fraction(2, 3), 'u': Fraction(1, 3)}
SIGNS = {'q': '-', 'e': '|', 's': '.', 'de': '|.', 'dq': '|-',
         'h': '--', 'dh': '---', 't': '-', 'u': '|'}


def read_line(text):
    tokens = []
    for entry in text.split():
        word, encoded = entry.rsplit(':', 1)
        codes = encoded.split(',')
        if not word or any(code not in DURATIONS for code in codes):
            raise ValueError(f'Ugyldig avskrift: {entry}')
        tokens.append(dict(text=None if word == '~' else word, codes=codes))
    return tokens


def line_length(tokens):
    return sum((DURATIONS[c] for t in tokens for c in t['codes']), Fraction())


def scanned_lines(source, verse):
    """Place the transcribed lines at the printed melodic landmarks.

    Optional lyric pickups replace the expressly printed alternative rests.
    No padding or tempo normalization is applied to the verse bodies.
    """
    pickup = read_line(verse['pickup'])
    body = [read_line(s) for s in verse['body']]
    if source['id'] == 'villemann-og-magnill':
        a, b, second_pickup, c, d = body
        if line_length(a) != 4 or line_length(b) not in (Fraction(5, 2), 3) or line_length(c) != 4 or line_length(d) != 3:
            raise ValueError(f"Villemann vers {verse['number']}: kontroller taktlengdene")
        if line_length(b) == Fraction(5, 2): b += read_line('~:e')
        if not second_pickup: second_pickup = read_line('~:e')
        if line_length(second_pickup) != Fraction(1, 2):
            raise ValueError('Den andre opptakten skal fylle ein åttedel')
        lines = [pickup + a + b,
                 read_line('hei:q fa-:q gra-:t ste:u lin-:t de-:u lau-:t vi:u al-:h le,:q ~:e'),
                 second_pickup + c + d,
                 read_line('Ved:t de:u ro-:q ne:t det:u lys-:q te:t å:u vin-:q ne.:h')]
        initial, expected = Fraction(1), Fraction(32)
    else:
        a, second_pickup, b = body
        tone2 = verse['track_id'] == 'horpa-tone-2'
        initial = Fraction(1, 2) if tone2 else Fraction(1, 4)
        expected = Fraction(34) if tone2 else Fraction(22)
        if line_length(a) != (Fraction(15, 2) if tone2 else Fraction(11, 2)) or line_length(b) != (8 if tone2 else 6):
            raise ValueError(f"Horpa vers {verse['number']}: kontroller fraselengdene")
        if tone2:
            middle = read_line('Ved:e san-:e,e de:h')
            if not second_pickup: second_pickup = read_line('~:q')
            ending = read_line('Bå-:dq,e ra:h ber’-:q e:e så:e vent:q eit:e,e viv:q i-:e frå:e lan-:h de.:q ~:e')
        else:
            middle = read_line('Ved:e san-:q de:de')
            if not second_pickup: second_pickup = read_line('~:s')
            ending = read_line('Bå-:de ra:s ber’-:u e:u så:u vent:de eit:s viv:u i-:u frå:u lan-:q de.:h ~:e,s')
        if line_length(second_pickup) != (1 if tone2 else Fraction(1, 4)):
            raise ValueError('Den andre opptakten har feil lengd')
        lines = [pickup + a, middle, second_pickup + b, ending]
    if not pickup:
        lines[0].insert(0, dict(text=None, codes=['q' if initial == 1 else 'e' if initial == Fraction(1,2) else 's']))
    elif line_length(pickup) != initial:
        raise ValueError('Den sungne opptakten har feil lengd')
    if sum(map(line_length, lines)) != expected:
        raise ValueError(f"Vers {verse['number']}: total rytmelengd stemmer ikkje")
    return lines, expected


def transcribe_song(source, bases):
    """Combine explicit rhythm with pitches at the same melodic positions.

    Each side-by-side symbol gets its own tone. A stacked symbol can only
    sustain one pitch; merging different pitches is an error. The few printed
    optional rests that carry words in later verses have explicit alternatives.
    """
    from bygg_melodiar import timeline, midi
    output, events, offset = [], [], Fraction()
    for verse in source['verses']:
        base = bases[verse['track_id']]
        reference = timeline(base)
        lines, length = scanned_lines(source, verse)
        position, rendered = Fraction(), []
        for line_index, line in enumerate(lines):
            tokens = []
            for token in line:
                start = position
                for code in token['codes']:
                    end = position + DURATIONS[code]
                    overlapping = [n for n in reference['events'] if Fraction(str(n['start'])).limit_denominator(192) < end and Fraction(str(n['start'] + n['duration'])).limit_denominator(192) > position]
                    pitches = {n['midi'] for n in overlapping if n['midi'] is not None}
                    if token['text'] is None:
                        initial_length = sum(Fraction(str(n[1])) for n in base.get('optional_pickup', []))
                        pitch = reference['events'][0]['midi'] if position < initial_length else None
                    elif len(pitches) == 1:
                        pitch = pitches.pop()
                    elif not pitches:
                        # These alternatives are printed above the rests in Horpa.
                        if source['id'] == 'horpa' and position == (Fraction(23,2) if verse['track_id'].endswith('2') else 8):
                            pitch = midi('A4' if verse['track_id'].endswith('2') else 'Eb4')
                        elif source['id'] == 'villemann-og-magnill' and position in (Fraction(15,2), Fraction(47,2)):
                            pitch = midi('A4' if position == Fraction(15,2) else 'F4')
                        else:
                            raise ValueError(f"Vers {verse['number']}: tekst på pause ved {position}")
                    else:
                        raise ValueError(f"Vers {verse['number']}: fleire tonehøgder under {token['text']} ved {position}: {pitches}")
                    events.append(dict(start=float(offset+position), duration=float(end-position), midi=pitch,
                                       optional_pickup=not bool(verse['pickup']) and position < sum(Fraction(str(n[1])) for n in base.get('optional_pickup', []))))
                    position = end
                tokens.append(dict(kind='pause' if token['text'] is None else 'syllable', text=token['text'],
                    signs=[SIGNS[c] for c in token['codes']], tuplets=[c in ('t','u') for c in token['codes']],
                    start=float(offset+start), end=float(offset+position)))
            rendered.append(dict(chorus=line_index in (1,3), tokens=tokens))
        output.append(dict(number=verse['number'], start=float(offset), duration=float(length), track_id=verse['track_id'],
                           optional_pickup=not bool(verse['pickup']), lines=rendered,
                           source_image=f"/melodi/skandering/kjelder/{source['id']}-{verse['printed_page']}.jpg",
                           printed_page=verse['printed_page']))
        offset += length
    return dict(duration=float(offset), verses=output, events=events)




def reference_track(base, verse, karaoke):
    """Write the first verse of each tune, retaining the book's bar divisions."""
    from bygg_melodiar import timeline, midi
    track = copy.deepcopy(base)
    track.pop('phrases', None)
    track['ties'], track['measures'], track['lyrics'] = [], [], []
    spelling = {midi(p): p for row in base['measures'] + [base.get('optional_pickup', [])] for p, _ in row if p}
    spelling.update({midi('Eb4'): 'Eb4', midi('A4'): 'A4'})
    tokens = {Fraction(str(t['start'])).limit_denominator(192): t['text']
              for line in karaoke['verses'][0]['lines'] for t in line['tokens'] if t['kind'] == 'syllable'}
    last_piece = {}
    for bar in timeline(base)['measures'][1:]:
        start = Fraction(str(bar['start'])).limit_denominator(192)
        end = start + Fraction(str(bar['duration'])).limit_denominator(192)
        notes, words = [], []
        measure_index = len(track['measures'])
        for event_index, event in enumerate(karaoke['events']):
            a = Fraction(str(event['start'])).limit_denominator(192)
            b = a + Fraction(str(event['duration'])).limit_denominator(192)
            if a >= end or b <= start: continue
            pitch = spelling.get(event['midi']) if event['midi'] is not None else None
            identity = [measure_index, len(notes)]
            if a < start and pitch is not None:
                track['ties'].append({'from': last_piece[event_index], 'to': identity})
            notes.append([pitch, float(min(b, end)-max(a, start))])
            words.append(tokens.get(a) if a >= start and pitch is not None else None)
            last_piece[event_index] = identity
        track['measures'].append(notes)
        track['lyrics'].append(words)
    return track


def public_document(source):
    from html import escape
    from bygg_melodiar import document
    title, slug = escape(source['title']), source['id']
    explanation = escape(source.get('melody_explanation', ''))
    details = f'<p>{explanation}</p>' if explanation else ''
    if details and source.get('collapse_melody_explanation'):
        details = f'<details class="scan-source"><summary>Om meloditilpassinga</summary>{details}</details>'
    content = f'''<p><a href="/melodi/{slug}/">Melodien til første vers</a> · <a href="/melodi/">Alle melodiane</a></p>
    <h1>{title}</h1>
    <p class="scan-intro">Spel heile songen og følg teksten. Stavinga som blir sungen, blir markert.</p>
    {details}
    <div id="scan-player" class="note-player"></div>
    <p id="scan-status" role="status">Hentar songen …</p>
    <section id="scan-lyrics" aria-labelledby="scan-lyrics-title">
      <h2 id="scan-lyrics-title">Alle versa med skandering</h2>
      <p class="scan-help">Du kan òg starte ved eit bestemt vers med «Spel frå vers …».</p>
      <ol id="scan-verses"></ol>
    </section>
    <details class="scan-about"><summary>Om skanderinga</summary>
      <p>Rytmen er avlesen manuelt frå skanderinga i boka. Tonehøgdene følgjer melodien som høyrer til. Teikn oppå kvarandre summerer lengda av éin tone; teikn side om side gir fleire tonar på same staving. Bogar med 3 viser triolar.</p>
      <p>Avspelinga av heile songen byggjer på denne skanderingsavskrifta. <a href="https://www.nb.no/items/e9e39468a63b5e2ab61f1590c22353aa?page=17" target="_blank" rel="noopener">Forklaringa i boka, side 17–18</a>.</p>
    </details>'''
    html = document(f"{source['title']} – heile songen", content, 3)
    start = html.index('  <script src=')
    stop = html.index('\n</head>', start)
    html = html[:start] + '''  <link rel="stylesheet" href="/stilar/skandering.css?v=20261207-versnummer">
  <script>window.danseMelodiar={root:new URL('/',location.href),groups:[]};</script>
  <script src="/skript/notar.js?v=20261206-1" defer></script>
  <script src="/skript/notespelar.js?v=20261209-turdans" defer></script>
  <script src="/skript/skandering.js?v=20261207-versvising" defer></script>''' + html[stop:]
    return '\n'.join(line.rstrip() for line in html.replace('<body>', '<body class="scan-song-page">').split('\n'))


def build_public(root=ROOT):
    from bygg_melodiar import timeline
    bases = {t['id']:t for t in json.loads((root/'notar/songdansar.json').read_text())['tracks']}
    registry_path = root/'redaksjon/data/skandering.json'
    registry = json.loads(registry_path.read_text()) if registry_path.exists() else []
    for slug in ('falkvord-lommannsson','villemann-og-magnill','horpa'):
        source_name = 'falkvord' if slug == 'falkvord-lommannsson' else slug
        source = json.loads((root/f'notar/skandering-{source_name}.json').read_text())
        source.setdefault('id', slug)
        source.setdefault('title', bases[source['track_id']]['title'] if 'track_id' in source else '')
        target = root/'melodi'/slug/'heile-songen'
        target.mkdir(parents=True, exist_ok=True)
        tracks = []
        if slug == 'falkvord-lommannsson':
            base = bases[source['track_id']]
            karaoke = karaoke_verses(base, source)
            karaoke['events'] = []
            for verse, rendered in zip(source['verses'], karaoke['verses']):
                track, xml = verse_track(base, verse, source)
                for event in timeline(track)['events']:
                    karaoke['events'].append(dict(event, start=rendered['start']+event['start'],
                        optional_pickup=rendered['optional_pickup'] and event['start'] == 0))
                rendered.update(track_id=base['id'],printed_page=126,
                    source_image=f'/melodi/skandering/kjelder/falkvord-vers-{verse["number"]}.jpg')
                if verse['number'] == 1: tracks.append((base['id'],track,xml))
            source['pages'] = [120,126]
        else:
            karaoke = transcribe_song(source, bases)
            seen = set()
            for verse in source['verses']:
                if verse['track_id'] in seen: continue
                seen.add(verse['track_id'])
                single = transcribe_song(dict(source,verses=[verse]),bases)
                track = reference_track(bases[verse['track_id']],verse,single)
                tracks.append((verse['track_id'],track,musicxml(track)))
        references = []
        for track_id, track, xml in tracks:
            digest = hashlib.sha256(xml.encode()).hexdigest()
            (target/f'{track_id}.musicxml').write_text(xml)
            references.append(dict(generation=source['generation'], id=track_id, variant=track.get('variant',''), tempo=track['tempo'], beat_unit=track['beat_unit'],
                preview_xml=xml,revision='scan-'+digest,content_hash=digest,
                optional_pickup_duration=sum(n[1] for n in track.get('optional_pickup',[])),
                musicxml=f'melodi/{slug}/heile-songen/{track_id}.musicxml', book_system_starts=book_breaks(track),
                source_url=f'https://www.nb.no/items/e9e39468a63b5e2ab61f1590c22353aa?page={source["pages"][0]}',
                score_images=bases[track_id].get('score_images',[])))
        # Feedback identifies the complete checked scansion, independently of the first-verse score.
        for track in references:
            base_xml = musicxml(bases[track['id']])
            base_hash = hashlib.sha256(base_xml.encode()).hexdigest()
            track['feedback_base'] = dict(track_id=track['id'], revision='base-'+base_hash, content_hash=base_hash)
        identity = dict(karaoke=karaoke, tracks=[t['feedback_base'] for t in references])
        digest = hashlib.sha256(json.dumps(identity, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
        revision = 'scansion-' + digest
        feedback = dict(song_id=slug, revision=revision)
        entry = dict(song_id=slug, title=source['title'], revision=revision,
                     tracks=[t['feedback_base'] for t in references],
                     verses=[dict(number=v['number'], start=v['start'],
                                  end=karaoke['verses'][i+1]['start'] if i+1<len(karaoke['verses']) else karaoke['duration'],
                                  track_id=v.get('track_id',references[0]['id']))
                             for i,v in enumerate(karaoke['verses'])])
        if not any(v['revision'] == revision for v in registry):
            registry.append(entry)
        group=dict(id=slug,title=source['title'],preview=True,feedback=feedback,tracks=references,karaoke=karaoke,
                   source_description='Norske folkedansar: songdansar (1985), side '+', '.join(map(str,source['pages']))+'.')
        from skanderingsutsnitt import attach_source_crops
        attach_source_crops(root, group)
        (target/'vers.json').write_text(json.dumps(group,ensure_ascii=False,separators=(',',':'))+'\n')
        (target/'index.html').write_text(public_document(source))
    registry_path.parent.mkdir(parents=True, exist_ok=True)
    registry_path.write_text(json.dumps(registry,ensure_ascii=False,indent=2)+'\n')
    shutil.copyfile(Path(__file__).with_name('skandering')/'karaoke.js',root/'skript/skandering.js')
    shutil.copyfile(Path(__file__).with_name('skandering')/'karaoke.css',root/'stilar/skandering.css')
    from bygg_songdansskandering_offentleg import build
    build(root)
    print('Bygde heile songen med skandering for Falkvord, Villemann og Horpa.')


if __name__ == '__main__':
    build_public()
