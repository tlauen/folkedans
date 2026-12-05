#!/usr/bin/env python3
"""Kontroller tidslinjer, bindebogar, kjelder og uttrykkeleg utelatne vers."""
import importlib.util
import json
from math import isclose
from bygg_songdansskandering import DRAFT, compile_song, reference, tokens, VALUES

spec=importlib.util.spec_from_file_location('avskrifter',DRAFT/'skandering/avskrifter.py')
source=importlib.util.module_from_spec(spec)
spec.loader.exec_module(source)
bases={row['id']:row for row in json.loads((DRAFT/'songdansar.json').read_text())['tracks']}
status={row['id']:row for row in json.loads((DRAFT/'skandering/status.json').read_text())}
count=0
for item in source.songs:
    base=bases[item['track_id']]
    result=compile_song(item,base)
    saved=json.loads((DRAFT/f'skandering/{item["id"]}.json').read_text())
    assert result==saved['karaoke'],item['id']+' må byggjast på nytt'
    _,reference_events,_=reference(base)
    length=float(reference(base)[0]['duration'])
    first=[e for e in result['events'] if e['start']<length]
    assert len(first)==len(reference_events),(item['id'],'bindebogar eller anslag i førsteverset')
    for event,expected in zip(first,reference_events):
        assert event['midi']==expected['midi'],(item['id'],'førstevers-tone')
        assert isclose(event['start'],float(expected['start']),abs_tol=1e-7)
        assert isclose(event['duration'],float(expected['duration']),abs_tol=1e-7)
    previous_end=0
    for verse in result['verses']:
        assert isclose(verse['start'],previous_end,abs_tol=1e-7)
        cues=[cue for line in verse['lines'] for cue in line['tokens']]
        end=verse['start']
        for cue in cues:
            assert isclose(cue['start'],end,abs_tol=1e-7),(item['id'],verse['number'],'hol i teksten')
            assert cue['end']>cue['start']
            end=cue['end']
        previous_end=verse['start']+verse['duration']
        assert isclose(end,previous_end,abs_tol=1e-7)
        assert (DRAFT/f'kjelder/{verse["printed_page"]}.jpg').is_file()
        entered=next(v for v in item['verses'] if v['number']==verse['number'])
        if entered.get('pitches'):assert (entered.get('pitch_review') or item.get('pitch_review')),(item['id'],'haldtonar treng grunngjeving')
    end=0
    for event in result['events']:
        assert isclose(event['start'],end,abs_tol=1e-7),(item['id'],'hol i lyden')
        assert event['duration']>0
        end=event['start']+event['duration']
    assert isclose(end,result['duration'],abs_tol=1e-7)
    pending=[v for v in item['verses'] if v.get('uncertainty')]
    assert len(result['verses'])+len(pending)==len(item['verses'])
    assert status[item['id']]['verse_numbers']==[v['number'] for v in result['verses']]
    for verse in pending:
        # Ei merking skal aldri skjule at kontrollen faktisk avviser kandidaten.
        candidate={**verse};candidate.pop('uncertainty')
        try:compile_song({**item,'verses':[item['verses'][0],candidate]},base)
        except ValueError:pass
        else:raise AssertionError((item['id'],verse['number'],'uavklart vers passerer og må vurderast på nytt'))
    count+=len(result['verses'])
print(f'OK: {len(source.songs)} spelarar, {count} vers med kontinuerleg lyd/tekst; førsteverset samsvarar også i bindebogane.')
