#!/usr/bin/env python3
"""Bygg prototypens notefil frå den visuelle avskrifta av NF:T s. 145.

Kjeldetaktar, første/andre avslutning, opptakt og fraseringsbogar er eksplisitte.
Dette endrar ikkje det publiserte melodiregisteret eller redaksjonsdatabasen.
"""
import hashlib
import json
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'folkedanspedia/kjelder/seksmannsril-notar.json'
OUTPUT = ROOT / 'folkedanspedia/seksmannsril-fra-asker'


def child(parent, name, text=None, **attributes):
    element = ET.SubElement(parent, name, attributes)
    if text is not None:
        element.text = str(text)
    return element


def build():
    source = json.loads(SOURCE.read_text())
    score = ET.Element('score-partwise', version='4.0')
    child(child(score, 'work'), 'work-title', source['title'])
    parts = child(score, 'part-list')
    child(child(parts, 'score-part', id='P1'), 'part-name', 'Melodi')
    part = child(score, 'part', id='P1')
    for index, data in enumerate(source['measures']):
        expected = .5 if index == 0 else 2
        assert sum(duration for _, duration in data['notes']) == expected
        measure = child(part, 'measure', number=data['number'], implicit='yes' if index == 0 else 'no')
        if data.get('new_system'):
            child(measure, 'print', **{'new-system': 'yes'})
        if index == 0:
            attributes = child(measure, 'attributes')
            child(attributes, 'divisions', 4)
            child(child(attributes, 'key'), 'fifths', source['key_fifths'])
            time = child(attributes, 'time')
            child(time, 'beats', 2)
            child(time, 'beat-type', 4)
            clef = child(attributes, 'clef')
            child(clef, 'sign', 'G')
            child(clef, 'line', 2)
            direction = child(measure, 'direction', placement='above')
            child(child(direction, 'direction-type'), 'words', 'M.M. ♩ ≈ 96–120')
            child(direction, 'sound', tempo=str(source['tempo']))
        if data.get('repeat_start'):
            child(child(measure, 'barline', location='left'), 'repeat', direction='forward')
        if data.get('ending'):
            child(child(measure, 'barline', location='left'), 'ending', number=str(data['ending']), type='start')
        for note_index, (pitch, duration) in enumerate(data['notes']):
            note = child(measure, 'note')
            if pitch is None:
                child(note, 'rest')
            else:
                p = child(note, 'pitch')
                child(p, 'step', pitch[0])
                if '#' in pitch:
                    child(p, 'alter', 1)
                child(p, 'octave', pitch[-1])
            child(note, 'duration', round(duration * 4))
            child(note, 'type', {1:'quarter', .5:'eighth', .25:'16th'}[duration])
            marks = [(kind, number) for number, (start, stop) in enumerate(data.get('slurs', []), 1)
                     for kind, endpoint in [('start', start), ('stop', stop)] if note_index == endpoint]
            if marks or (note_index == 0 and data.get('upbow')):
                notation = child(note, 'notations')
                for kind, number in marks:
                    child(notation, 'slur', number=str(number), type=kind)
                if note_index == 0 and data.get('upbow'):
                    child(child(notation, 'technical'), 'up-bow')
            if data.get('appels') and note_index < 3:
                child(child(note, 'lyric'), 'text', 'app.')
        if data.get('ending') or data.get('repeat_end'):
            bar = child(measure, 'barline', location='right')
            if data.get('ending'):
                child(bar, 'ending', number=str(data['ending']), type='stop')
            if data.get('repeat_end'):
                child(bar, 'repeat', direction='backward', times='2')
    ET.indent(score)
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(score, encoding='unicode') + '\n'
    OUTPUT.mkdir(exist_ok=True)
    (OUTPUT / 'seksmannsril.musicxml').write_text(xml)
    digest = hashlib.sha256(xml.encode()).hexdigest()
    group = dict(id='seksmannsril-fra-asker', title=source['title'], source_title=source['source'], preview=True,
                 tracks=[dict(id='seksmannsril-fra-asker-nft', variant='', tempo=source['tempo'], beat_unit=1,
                              book_notation=True, musicxml='folkedanspedia/seksmannsril-fra-asker/seksmannsril.musicxml',
                              preview_xml=xml, source_url=source['source_url'], comment=source['source'],
                              generation=dict(date=source['date'], agent='Codex'),
                              content_hash=digest, revision='base-'+digest,
                              score_images=['folkedanspedia/kjelder/seksmannsril-notar-145.png'])])
    (OUTPUT / 'melodi.js').write_text('// Generert av verktoy/bygg_seksmannsril_notar.py. Berre denne prototypen.\nwindow.DANSEMELODIAR = ' + json.dumps([group], ensure_ascii=False, indent=2) + ';\n')


if __name__ == '__main__':
    build()
