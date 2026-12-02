"""Bygg melodifiler, boktilknytingar og lesbare spelarsider frå manuelle avskrifter.

Notane blir ikkje tolka automatisk. Kjelde, melodivariant og avspelingsrekkjefølgje
står i notar/songdansar.json. Nettlesaren treng berre dei ferdige JSON-filene.
"""
from fractions import Fraction
from html import escape
import json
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
        played.append(dict(source_measure=measure_index+1, start=start, duration=offset-start))
    for event in events:
        event['start'], event['duration'] = float(event['start']), float(event['duration'])
    for measure in played:
        measure['start'], measure['duration'] = float(measure['start']), float(measure['duration'])
    return dict(id=track['id'], tempo=track['tempo'], beat_unit=track['beat_unit'],
                duration=float(offset), events=events, measures=played)


def document(title, content, depth):
    prefix = '../' * depth
    return f'''<!doctype html>
<html lang="nn">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)} – folkedans.net</title>
  <link rel="stylesheet" href="{prefix}stilar/hovud.css?v=20261130-uu1">
  <link rel="stylesheet" href="{prefix}stilar/notespelar.css?v=1">
  <script src="{prefix}skript/kjelder/melodiar.js?v=1" defer></script>
  <script src="{prefix}skript/melodi-register.js?v=1" defer></script>
  <script src="{prefix}skript/notespelar.js?v=1" defer></script>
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
    ids = [track['id'] for track in tracks]
    if len(ids) != len(set(ids)) or any(not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', name) for name in ids):
        raise ValueError('Melodi-ID-ar må vere unike, lesbare filnamn')
    data_dir = root / 'melodi/data'
    data_dir.mkdir(parents=True, exist_ok=True)
    catalog = []
    claimed = set()
    for group in groups:
        selected = [track for track in tracks if track['table_page'] == group['table_page']]
        if not selected:
            raise ValueError(f"Manglar avskrift: {group['title']}")
        item = dict(group, source_code='NF:S', source_title=source['book']['title'], tracks=[])
        for track in selected:
            claimed.add(track['id'])
            playback = timeline(track)
            filename = f"melodi/data/{track['id']}.json"
            (root / filename).write_text(json.dumps(playback, ensure_ascii=False, separators=(',', ':')) + '\n')
            pages = track['source_pages']
            comment = 'Valfri opptakt er utelaten.' if track.get('optional_pickup') else ''
            if track.get('play_order'):
                comment += (' ' if comment else '') + 'Repetisjonane i notane er med.'
            item['tracks'].append(dict(id=track['id'], variant=track.get('variant', ''), file=filename,
                source_pages=pages, source_url=f"https://www.nb.no/items/{source['book']['nb_id']}?page={pages[0]}", comment=comment))
        catalog.append(item)
        directory = root / 'melodi' / group['id']
        directory.mkdir(exist_ok=True)
        content = f'''    <p><a href="../../#songdans">Dansane</a> · <a href="../">Alle melodiane</a></p>
    <h1>{escape(group['title'])}</h1>
    <p>Spel melodien frå {escape(source['book']['title'])}. Du kan justere tempoet og gjenta melodien.</p>
    <div data-note-song="{escape(group['id'], quote=True)}" class="note-player"></div>
    <noscript><p>Slå på JavaScript for å spele notane.</p></noscript>
    <p>Melodien er avskriven frå notane i boka. <a href="{escape(item['tracks'][0]['source_url'], quote=True)}" target="_blank" rel="noopener">Opne notekjelda hos Nasjonalbiblioteket</a>.</p>'''
        (directory / 'index.html').write_text(document(group['title'], content, 2))
    if claimed != set(ids):
        raise ValueError('Ei avskrift manglar tilknyting til ein song')
    (root / 'skript/kjelder/melodiar.js').write_text('// Generert av verktoy/bygg_melodiar.py.\nwindow.DANSEMELODIAR = ' + json.dumps(catalog, ensure_ascii=False, indent=2) + ';\n')
    listing = '\n'.join(f'      <li><a href="{group["id"]}/">{escape(group["title"])}</a></li>' for group in groups)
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
