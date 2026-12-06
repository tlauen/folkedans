"""Kople kontrollerte versutsnitt til visinga utan å endre avspelingsidentiteten."""
from functools import lru_cache
import copy
import json


@lru_cache(maxsize=None)
def source_crops(root):
    data = json.loads((root / 'notar/skandering-utsnitt.json').read_text())
    if data.get('version') != 1:
        raise ValueError('Ukjend versjon av skanderingsutsnitta')
    for song, verses in data['songs'].items():
        for number, parts in verses.items():
            if not parts:
                raise ValueError(f'Manglar kjeldeutsnitt: {song}, vers {number}')
            for part in parts:
                source = part['source']
                if not source.startswith('/melodi/skandering/kjelder/') or '..' in source:
                    raise ValueError(f'Ugyldig kjeldebilete: {source}')
                if not (root / source.lstrip('/')).is_file():
                    raise ValueError(f'Manglar kjeldebilete: {source}')
                width, height = part['size']
                left, top, right, bottom = part['crop']
                if not all(type(n) is int for n in [width, height, left, top, right, bottom]):
                    raise ValueError(f'Utsnitt må ha heile pikselkoordinatar: {song}, vers {number}')
                if not (0 <= left < right <= width and 0 <= top < bottom <= height):
                    raise ValueError(f'Utsnitt utanfor kjeldebiletet: {song}, vers {number}')
    return data['songs']


def attach_source_crops(root, group):
    """Kall etter utrekning av revisjonen; berre visingsmetadata blir lagde til."""
    song = group['id']
    entries = source_crops(root).get(song, {})
    for verse in group['karaoke']['verses']:
        parts = entries.get(str(verse['number']))
        if not parts:
            raise ValueError(f'Manglar versvist kjeldeutsnitt: {song}, vers {verse["number"]}')
        verse['source_crops'] = copy.deepcopy(parts)
