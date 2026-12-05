"""Bygg melodifiler, boktilknytingar og lesbare spelarsider frå manuelle avskrifter.

Notane blir ikkje tolka automatisk. Kjelde, melodivariant og avspelingsrekkjefølgje
står i notar/songdansar.json. Nettlesaren treng berre dei ferdige JSON-filene.
"""
from fractions import Fraction
from html import escape
import json
import hashlib
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
STEPS = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(pitch):
    if pitch is None:
        return None
    match = re.fullmatch(r'([A-G])([b#]?)([0-8])', pitch)
    if not match:
        raise ValueError(f'Ugyldig tone: {pitch!r}')
    step, accidental, octave = match.groups()
    value = 12 * (int(octave) + 1) + STEPS[step] + {'b': -1, '#': 1, '': 0}[accidental]
    if not 21 <= value <= 108:
        raise ValueError(f'Tonen er utanfor pianoet: {pitch}')
    return value


def timeline(track):
    """Utfør repetisjonar og bind saman bundne tonar utan å finne på taktfyll."""
    if track.get('book_notation'):
        from boknotasjon import grace_performance
        return grace_performance(track,timeline({**track,'book_notation':False}),midi)
    measures = track['measures']
    if not measures or track.get('uncertainties'):
        raise ValueError(f"Avskrifta er ikkje klar: {track['id']}")
    order = track.get('play_order', list(range(len(measures))))
    if not order or any(not isinstance(i, int) or not 0 <= i < len(measures) for i in order):
        raise ValueError(f"Ugyldig avspelingsrekkjefølgje: {track['id']}")
    ties = {}
    for tie in track.get('ties', []):
        first, second = tuple(tie['from']), tuple(tie['to'])
        a, b = measures[first[0]][first[1]], measures[second[0]][second[1]]
        if a[0] is None or a[0] != b[0] or second in ties:
            raise ValueError(f"Ugyldig bindeboge: {track['id']} {tie}")
        ties[second] = first
    events, played, offset, previous = [], [], Fraction(0), None
    pickup = track.get('optional_pickup', [])
    if pickup:
        if not isinstance(pickup, list):
            raise ValueError(f"Opptakten må ha notar: {track['id']}")
        for pitch, length in pickup:
            duration = Fraction(str(length))
            if duration <= 0:
                raise ValueError('Opptakten må ha positiv notelengd')
            events.append(dict(start=offset, duration=duration, midi=midi(pitch), measure=0))
            offset += duration
        played.append(dict(source_measure=0, start=Fraction(0), duration=offset, phrase='Opptakt'))
    for measure_index in order:
        start = offset
        for note_index, (pitch, length) in enumerate(measures[measure_index]):
            duration = Fraction(str(length)).limit_denominator(192)
            if duration <= 0:
                raise ValueError('Notelengda må vere positiv')
            identity = (measure_index, note_index)
            if identity in ties:
                if previous != ties[identity] or not events or events[-1]['midi'] != midi(pitch):
                    raise ValueError(f"Bindebogen passar ikkje med rekkjefølgja: {track['id']} {identity}")
                events[-1]['duration'] += duration
            else:
                events.append(dict(start=offset, duration=duration, midi=midi(pitch), measure=measure_index+1))
            offset += duration
            previous = identity
        measure = dict(source_measure=measure_index+1, start=start, duration=offset-start)
        if track.get('phrases'):
            if len(track['phrases']) != len(measures):
                raise ValueError(f"Tekstfrasane passar ikkje til taktane: {track['id']}")
            measure['phrase'] = track['phrases'][measure_index]
        played.append(measure)
    for event in events:
        event['start'], event['duration'] = float(event['start']), float(event['duration'])
    for measure in played:
        measure['start'], measure['duration'] = float(measure['start']), float(measure['duration'])
    return dict(id=track['id'], tempo=track['tempo'], beat_unit=track['beat_unit'],
                duration=float(offset), events=events, measures=played)


def written_order(track):
    """Bevar kontrollerte repetisjonsteikn, og kontroller avspelingsrekkjefølgja."""
    sections = track.get('repeat_sections', [])
    if not sections:
        return track.get('play_order', list(range(len(track['measures']))))
    expanded, previous_end = [], 0
    for section in sections:
        start, end, times = (section[key] for key in ('start', 'end', 'times'))
        if any(type(n) is not int for n in (start, end, times)) or not (previous_end < start <= end <= len(track['measures']) and 2 <= times <= 4):
            raise ValueError(f"Ugyldig repetisjon: {track['id']}")
        expanded.extend(range(previous_end, start - 1))
        expanded.extend(list(range(start - 1, end)) * times)
        previous_end = end
    expanded.extend(range(previous_end, len(track['measures'])))
    if expanded != track.get('play_order'):
        raise ValueError(f"Repetisjonsteikna samsvarar ikkje med avspelinga: {track['id']}")
    return list(range(len(track['measures'])))


def book_breaks(track):
    """Omset kjeldetaktar til taktnummer i den normaliserte avspelingsfila.

    Ei fast opptakt er første kjeldetakt, medan ei valfri opptakt ligg separat.
    Repetisjonsteikn brukar kjelderekkja; eldre utskrivne repetisjonar får eigne brot.
    """
    starts = track.get('book_system_starts', [])
    if any(type(n) is not int or not 2 <= n <= len(track['measures']) for n in starts):
        raise ValueError(f"Ugyldig linjeskift i boknotane: {track['id']}")
    order = written_order(track)
    optional = bool(track.get('optional_pickup'))
    first_duration = sum(float(note[1]) for note in track['measures'][order[0]])
    mandatory_pickup = not optional and first_duration < track['meter'][0] * 4 / track['meter'][1] - 1e-6
    return [index + (0 if mandatory_pickup else 1)
            for index, source_index in enumerate(order)
            if source_index + 1 in starts or (index > 0 and source_index <= order[index - 1])]


def musicxml(track):
    """Eksporter den kontrollerte avskrifta med dokumenterte repetisjonsteikn.

    Opptakten står i takt 0, og bindebogar
    blir tekne vare på. Tekstfrasar er takttekst, ikkje gjetta noteplassering.
    """
    if track.get('book_notation'):
        from boknotasjon import format_book_score
        written={**track,'book_notation':False}
        if track.get('volta_repeat'):written['play_order']=list(range(len(track['measures'])))
        return format_book_score(track,musicxml(written))
    import xml.etree.ElementTree as ET
    slur_marks = {}
    occupied = {}
    for slur in track.get('slurs', []):
        start, stop = tuple(slur['from']), tuple(slur['to'])
        number = slur.get('number', 1)
        if type(number) is not int or not 1 <= number <= 16 or start >= stop:
            raise ValueError('Ugyldig fraseringsboge')
        for endpoint in (start, stop):
            if len(endpoint) != 2 or any(type(n) is not int for n in endpoint):
                raise ValueError('Ugyldig fraseringsboge')
            m, n = endpoint
            if not (0 <= m < len(track['measures']) and 0 <= n < len(track['measures'][m])) or track['measures'][m][n][0] is None:
                raise ValueError('Fraseringsbogen må peike på skrivne tonar')
        for other_start, other_stop in occupied.setdefault(number, []):
            if start < other_stop and stop > other_start:
                raise ValueError('Overlappande fraseringsbogar må ha ulike nummer')
        occupied[number].append((start, stop))
        slur_marks.setdefault(start, []).append(('start', number))
        slur_marks.setdefault(stop, []).append(('stop', number))
    lyrics = track.get('lyrics')
    if lyrics is not None:
        if len(lyrics) != len(track['measures']):
            raise ValueError(f"Songteksten passar ikkje til taktane: {track['id']}")
        for words, notes in zip(lyrics, track['measures']):
            if len(words) != len(notes) or any(word and pitch is None for word, (pitch, _) in zip(words, notes)):
                raise ValueError(f"Songteksten passar ikkje til notane: {track['id']}")
    score = ET.Element('score-partwise', version='4.0')
    work = ET.SubElement(score, 'work')
    ET.SubElement(work, 'work-title').text = track['title']
    parts = ET.SubElement(score, 'part-list')
    part_info = ET.SubElement(parts, 'score-part', id='P1')
    ET.SubElement(part_info, 'part-name').text = track['title']
    part = ET.SubElement(score, 'part', id='P1')
    order = written_order(track)
    sequence = [(index, track['measures'][index]) for index in order]
    if track.get('optional_pickup'):
        sequence.insert(0, (-1, track['optional_pickup']))
    changes = {item['measure']: item['meter'] for item in track.get('meter_changes', [])}
    meter = track['meter']
    for sequence_index, (source_index, notes) in enumerate(sequence):
        attributes = {'number': str(sequence_index if track.get('optional_pickup') else sequence_index+1), 'implicit': 'yes'}
        if source_index == -1:
            attributes['implicit'] = 'yes'
        measure = ET.SubElement(part, 'measure', attributes)
        source_meter = track['meter']
        for number, value in sorted(changes.items()):
            if number <= source_index+1:
                source_meter = value
        if sequence_index == 0 or source_meter != meter:
            attr = ET.SubElement(measure, 'attributes')
            ET.SubElement(attr, 'divisions').text = '192'
            key = ET.SubElement(attr, 'key')
            ET.SubElement(key, 'fifths').text = str(track.get('key_fifths', 0))
            time = ET.SubElement(attr, 'time')
            ET.SubElement(time, 'beats').text = str(source_meter[0])
            ET.SubElement(time, 'beat-type').text = str(source_meter[1])
            if sequence_index == 0:
                clef = ET.SubElement(attr, 'clef')
                ET.SubElement(clef, 'sign').text = 'G'
                ET.SubElement(clef, 'line').text = '2'
            meter = source_meter
        if sequence_index == 0:
            direction = ET.SubElement(measure, 'direction')
            dtype = ET.SubElement(direction, 'direction-type')
            ET.SubElement(dtype, 'words').text = 'Tempo for avspeling'
            ET.SubElement(direction, 'sound', tempo=str(track['tempo']*track['beat_unit']))
        if source_index >= 0 and track.get('phrases') and not track.get('lyrics'):
            direction = ET.SubElement(measure, 'direction')
            dtype = ET.SubElement(direction, 'direction-type')
            ET.SubElement(dtype, 'words').text = track['phrases'][source_index]
        for note_index, (pitch, length) in enumerate(notes):
            for mark in track.get('directions', []):
                if mark['at'] == [source_index, note_index]:
                    direction = ET.SubElement(measure, 'direction', placement='above')
                    dtype = ET.SubElement(direction, 'direction-type')
                    ET.SubElement(dtype, 'words').text = mark['text']
            note = ET.SubElement(measure, 'note')
            if pitch is None:
                ET.SubElement(note, 'rest')
            else:
                step, accidental, octave = re.fullmatch(r'([A-G])([b#]?)([0-8])', pitch).groups()
                p = ET.SubElement(note, 'pitch')
                ET.SubElement(p, 'step').text = step
                if accidental:
                    ET.SubElement(p, 'alter').text = str({'b': -1, '#': 1}[accidental])
                ET.SubElement(p, 'octave').text = octave
            ET.SubElement(note, 'duration').text = str(round(float(length)*192))
            identity = [source_index, note_index]
            tied = []
            for tie in track.get('ties', []):
                if identity == tie['to']:
                    tied.append('stop')
                if identity == tie['from']:
                    tied.append('start')
            for kind in tied:
                ET.SubElement(note, 'tie', type=kind)
            length_fraction = Fraction(str(length)).limit_denominator(192)
            types = ['whole', 'half', 'quarter', 'eighth', '16th', '32nd', '64th', '128th']
            candidates = [(name, dots, Fraction(4, 2**i) * (2-Fraction(1, 2**dots)))
                          for i, name in enumerate(types) for dots in range(3)]
            match = next(((name, dots, False) for name, dots, value in candidates if value == length_fraction), None)
            if match is None:
                match = next(((name, dots, True) for name, dots, value in candidates if value*Fraction(2,3) == length_fraction), None)
            if match is None:
                raise ValueError(f'Ukjend notelengd: {length}')
            name, dots, triplet = match
            ET.SubElement(note, 'type').text = name
            for _ in range(dots):
                ET.SubElement(note, 'dot')
            if triplet:
                modification = ET.SubElement(note, 'time-modification')
                ET.SubElement(modification, 'actual-notes').text = '3'
                ET.SubElement(modification, 'normal-notes').text = '2'
            slurred = slur_marks.get((source_index, note_index), [])
            if tied or slurred:
                notation = ET.SubElement(note, 'notations')
                for kind in tied:
                    ET.SubElement(notation, 'tied', type=kind)
                for kind, number in sorted(slurred, key=lambda mark: mark[0] != 'stop'):
                    ET.SubElement(notation, 'slur', type=kind, number=str(number))
            if source_index >= 0 and track.get('lyrics'):
                words = track['lyrics'][source_index]
                if len(words) != len(notes):
                    raise ValueError(f"Songteksten passar ikkje til notane: {track['id']}")
                word = words[note_index]
                if word:
                    lyric = ET.SubElement(note, 'lyric', number='1')
                    # A melisma may separate two syllables belonging to the same word.
                    earlier = [w for row in track['lyrics'][:source_index] for w in row if w]
                    earlier += [w for w in words[:note_index] if w]
                    continuation = bool(earlier and earlier[-1].endswith('-'))
                    syllabic = ('middle' if continuation else 'begin') if word.endswith('-') else ('end' if continuation else 'single')
                    ET.SubElement(lyric, 'syllabic').text = syllabic
                    ET.SubElement(lyric, 'text').text = word.rstrip('-')
        for section in track.get('repeat_sections', []):
            if source_index + 1 == section['start']:
                bar = ET.SubElement(measure, 'barline', location='left')
                ET.SubElement(bar, 'repeat', direction='forward')
            if source_index + 1 == section['end']:
                bar = ET.SubElement(measure, 'barline', location='right')
                ET.SubElement(bar, 'repeat', direction='backward', times=str(section['times']))
    ET.indent(score)
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(score, encoding='unicode') + '\n'


def document(title, content, depth):
    prefix = '../' * depth
    return f'''<!doctype html>
<html lang="nn">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)} – folkedans.net</title>
  <link rel="stylesheet" href="{prefix}stilar/hovud.css?v=20261130-uu1">
  <link rel="stylesheet" href="{prefix}stilar/notespelar.css?v=20261204-3">
  <script src="{prefix}skript/kjelder/melodiar.js?v=20261205-1" defer></script>
  <script src="{prefix}skript/melodi-register.js?v=2" defer></script>
  <script src="{prefix}skript/notespelar.js?v=20261205-1" defer></script>
</head>
<body>
  <!-- felles-topp:start -->
  <div id="topp-include"></div>
  <!-- felles-topp:slutt -->
  <main class="note-page" id="melodi-side" tabindex="-1">
{content}
  </main>
  <!-- felles-kolofon:start -->
  <div id="kolofon-include"></div>
  <!-- felles-kolofon:slutt -->
  <script src="{prefix}skript/inkluder.js?v=20261130-uu1" defer></script>
</body>
</html>
'''


def build(root=ROOT):
    source = json.loads((root / 'notar/songdansar.json').read_text())
    groups = source['songs']
    tracks = source['tracks']
    # Every checked source explicitly declares the book's key signature, including zero.
    for track in tracks:
        fifths = track.get('key_fifths')
        if type(fifths) is not int or not -7 <= fifths <= 7:
            raise ValueError(f"Manglar gyldige faste forteikn: {track['id']}")
    ids = [track['id'] for track in tracks]
    if len(ids) != len(set(ids)) or any(not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', name) for name in ids):
        raise ValueError('Melodi-ID-ar må vere unike, lesbare filnamn')
    data_dir = root / 'melodi/data'
    data_dir.mkdir(parents=True, exist_ok=True)
    catalog = []
    editorial_tracks = []
    claimed = set()
    for group in groups:
        selected = [track for track in tracks if track['table_page'] == group['table_page']]
        if not selected:
            raise ValueError(f"Manglar avskrift: {group['title']}")
        item = dict(group, source_code='NF:S', source_title=source['book']['title'], tracks=[])
        if group.get('scansion') or group['id'] in ('falkvord-lommannsson','villemann-og-magnill','horpa'):
            item['karaoke_url'] = f"melodi/{group['id']}/heile-songen/"
        for track in selected:
            claimed.add(track['id'])
            playback = timeline(track)
            pickup_duration = sum(float(note[1]) for note in track.get('optional_pickup', []))
            book_system_starts = book_breaks(track)
            if track.get('book_notation'):book_system_starts=[]
            xml = musicxml(track)
            content_hash = hashlib.sha256(xml.encode()).hexdigest()
            revision = 'base-' + content_hash
            (data_dir / f"{track['id']}.musicxml").write_text(xml)
            editorial_tracks.append(dict(generation=track['generation'], id=track['id'], title=track['title'], variant=track.get('variant', ''),
                group_id=group['id'], tempo=track['tempo'], beat_unit=track['beat_unit'],
                optional_pickup_duration=pickup_duration, book_system_starts=book_system_starts,
                revision=revision, content_hash=content_hash, xml=xml,
                source_url=f"https://www.nb.no/items/{source['book']['nb_id']}?page={track['source_pages'][0]}"))
            filename = f"melodi/data/{track['id']}.json"
            (root / filename).write_text(json.dumps(playback, ensure_ascii=False, separators=(',', ':')) + '\n')
            pages = track['source_pages']
            comment = track.get('interpretation_note', '')
            if track.get('play_order'):
                comment += (' ' if comment else '') + 'Repetisjonane i notane er med.'
            item['tracks'].append(dict(generation=track['generation'], id=track['id'], tempo=track['tempo'], beat_unit=track['beat_unit'], revision=revision, content_hash=content_hash, variant=track.get('variant', ''), file=filename,
                optional_pickup_duration=pickup_duration, book_system_starts=book_system_starts,
                score_images=track.get('score_images', []), musicxml=f"melodi/data/{track['id']}.musicxml",
                book_notation=track.get('book_notation',False),optional_inner_notes=track.get('optional_inner_notes',[]),
                source_pages=pages, source_url=f"https://www.nb.no/items/{source['book']['nb_id']}?page={pages[0]}", comment=comment))
        catalog.append(item)
        directory = root / 'melodi' / group['id']
        directory.mkdir(exist_ok=True)
        karaoke_link = f'\n    <p><a class="note-whole-song" href="/{item["karaoke_url"]}">Spel heile songen med skandering</a></p>' if item.get('karaoke_url') else ''
        content = f'''    <p><a href="/#songdans">Dansane</a> · <a href="/melodi/">Alle melodiane</a></p>
    <h1>{escape(group['title'])}</h1>{karaoke_link}
    <p>Lytt til melodien og følg notane. Du kan justere tempoet og gjenta avspelinga.</p>
    <div data-note-song="{escape(group['id'], quote=True)}" class="note-player"></div>
    <noscript><p>Slå på JavaScript for å spele notane. Kjelde: <a href="{escape(item['tracks'][0]['source_url'], quote=True)}">Nasjonalbiblioteket</a>.</p></noscript>'''
        (directory / 'index.html').write_text(document(group['title'], content, 2))
    if claimed != set(ids):
        raise ValueError('Ei avskrift manglar tilknyting til ein song')
    (root / 'skript/kjelder/melodiar.js').write_text('// Generert av verktoy/bygg_melodiar.py.\nwindow.DANSEMELODIAR = ' + json.dumps(catalog, ensure_ascii=False, indent=2) + ';\n')
    (root / 'redaksjon/data').mkdir(parents=True, exist_ok=True)
    (root / 'redaksjon/data/melodiar.json').write_text(json.dumps(editorial_tracks, ensure_ascii=False, indent=2) + '\n')
    if (root/'notar/avklaringar.json').exists():
        unresolved=json.loads((root/'notar/avklaringar.json').read_text())
        blocks=[]
        pending=[row for row in unresolved if row.get('status')!='avklart']
        for row in unresolved:
            if row.get('status')=='avklart':
                detail=f'<p>{escape(row["decision"])}</p><p>{escape(row["decision_source"])}</p><p><a href="/melodi/{row["id"]}/">Opne avspelinga</a></p>'
            else:
                issues=''.join('<li>'+escape(issue)+'</li>' for issue in row['issues'])
                detail=f'<p>Ikkje publisert som avspeling.</p><ul>{issues}</ul>'
            blocks.append(f'<section><h2>{escape(row["title"])}</h2><p>Side {", ".join(map(str,row["pages"]))}.</p>{detail}<p><a href="{escape(row["source_url"],quote=True)}">Sjå boka hos Nasjonalbiblioteket</a></p><details><summary>Vis originalnotane</summary><img src="/{row["image"]}" alt="Originalnotar til {escape(row["title"],quote=True)}" style="max-width:100%;height:auto"></details></section>')
        intro='Desse avskriftene ventar på avklaring av kjelda før dei kan publiserast som avspeling.' if pending else 'Alle dei tre tidlegare spørsmåla er avklarte. Songane har no avspeling. Avklaringane står nedanfor.'
        target=root/'melodi/avklaringar';target.mkdir(exist_ok=True)
        (target/'index.html').write_text(document('Avklaringar av songdansnotar','<p><a href="/melodi/">Alle melodiane</a></p><h1>Avklaringar av songdansnotar</h1><p>'+intro+'</p>'+''.join(blocks),2))
    listing = '\n'.join(f'      <li><a href="/melodi/{group["id"]}/">{escape(group["title"])}</a></li>' for group in groups)
    content = f'''    <p><a href="../#songdans">Til Dansane</a></p>
    <h1>Spel notar</h1>
    <p>Melodiar frå Norske folkedansar: songdansar, spelte med pianolyd. Du finn òg avspelinga i kolonnen «Melodi» under Dansane.</p>
    <ul class="note-song-list">
{listing}
    </ul>'''
    (root / 'melodi/index.html').write_text(document('Spel notar', content, 1))
    print(f'Bygde {len(tracks)} avspelingar for {len(groups)} songar.')


if __name__ == '__main__':
    build()
