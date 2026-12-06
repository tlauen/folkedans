"""Publiseringsgrensa og tidslinjene for dei nye songdansane."""
import importlib.util
import json
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'verktoy'))
from songdansskandering import compile_song,reference
spec=importlib.util.spec_from_file_location('songdansskandering',ROOT/'notar/skandering-songdansar.py')
source=importlib.util.module_from_spec(spec);spec.loader.exec_module(source)

class Songdansar(unittest.TestCase):
    def test_ready_scores_match_reference_and_all_verses_are_present(self):
        bases={t['id']:t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        count=0
        for item in source.songs:
            base=bases[item['track_id']];result=compile_song(item,base)
            self.assertEqual(len(result['verses']),len(item['verses']))
            ref,events,_=reference(base)
            first=[event for event in result['events'] if event['start']<ref['duration']]
            self.assertEqual(len(first),len(events),item['id'])
            for got,expected in zip(first,events):
                self.assertEqual(got['midi'],expected['midi'])
                self.assertAlmostEqual(got['start'],float(expected['start']))
                self.assertAlmostEqual(got['duration'],float(expected['duration']))
            end=0
            for event in result['events']:
                self.assertAlmostEqual(event['start'],end)
                self.assertGreater(event['duration'],0)
                end=event['start']+event['duration']
            self.assertAlmostEqual(end,result['duration'])
            count+=len(result['verses'])
        self.assertEqual(count,1012)

    def test_requested_collection_is_complete_including_all_three_ormen_tunes(self):
        expected={'jomfruva-ingebjor':30,'heimo-og-nykkjen':25,'gudmund-og-signeliti':25,
                  'olav-liljekrans':33,'margjit-hjukse':22,'liti-kjersti':24,
                  'tre-sma-moyar':17,'herre-per-i-rikje':25,'inga-litimor':17,
                  'dvergemoy':60,'asmund-fraegdegjeva':9,'fanteguten':30,
                  'mannen-og-konen':4,'krakevisa-i':18,'krakevisa-ii':18,
                  'aksel-tarn-visa':10,'lavgrisen':16,'zinklars-vise':19,
                  'ormen-lange-i':85,'ormen-lange-ii':85,'ormen-lange-iii':85}
        items={s['id']:s for s in source.songs}
        for name,count in expected.items():
            self.assertEqual([v['number'] for v in items[name]['verses']],list(range(1,count+1)),name)
        self.assertEqual(items['ormen-lange-ii']['route'],'tone-ii')
        self.assertEqual(items['ormen-lange-iii']['route'],'tone-iii')

    def test_grace_notes_share_one_syllable_and_duplets_keep_their_book_signs(self):
        bases={t['id']:t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        items={s['id']:s for s in source.songs}
        result=compile_song(items['asmund-fraegdegjeva'],bases['asmund-fraegdegjeva'])
        notes=[e for e in result['events'] if 24.5<=e['start']<25.5]
        self.assertEqual([(e['midi'],e['duration']) for e in notes],[(60,.125),(63,.875)])
        word=next(t for t in result['verses'][0]['lines'][-1]['tokens'] if t['text']=='Der')
        self.assertEqual((word['start'],word['end']),(24.5,25.5))
        result=compile_song(items['dvergemoy'],bases['dvergemoy'])
        words=result['verses'][0]['lines'][-2]['tokens']
        self.assertEqual([t['signs'] for t in words[:6]],[['--']]*6)
        self.assertEqual([t['tuplets'] for t in words[:6]],[[2]]*6)

    def test_dvergemoy_interpretations_preserve_the_written_pitch_contour(self):
        base=next(t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks'] if t['id']=='dvergemoy')
        item=next(s for s in source.songs if s['id']=='dvergemoy')
        result=compile_song(item,base)
        def contour(notes):
            pitches=[]
            for note in notes:
                if note['midi'] is not None and (not pitches or pitches[-1]!=note['midi']):pitches.append(note['midi'])
            return pitches
        expected=contour(e for e in reference(base)[1] if e['start']<42)
        for verse in result['verses']:
            end=verse['lines'][4]['tokens'][0]['start']
            actual=contour(e for e in result['events'] if verse['start']<=e['start']<end)
            self.assertEqual(actual,expected,verse['number'])

    def test_resolved_sources_and_variable_meter(self):
        decisions=json.loads((ROOT/'notar/avklaringar.json').read_text())
        self.assertEqual(len(decisions),3)
        bases={t['id']:t for t in json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']}
        for song in decisions:
            self.assertEqual(song['status'],'avklart')
            self.assertTrue((ROOT/song['image']).is_file())
            self.assertFalse(bases[song['id']]['uncertainties'])
        self.assertEqual(bases['bukkevisa']['meter'],[4,8])
        free=bases['aa-eg-ser-paa-deg']
        self.assertEqual(free['meter'],[3,4])
        self.assertEqual([sum(n[1] for n in m) for m in free['measures']],[.5,3,4,3,4.75,3,3,3,4.5])
        here=next(s for s in source.songs if s['id']=='herekall-lever-fredlaus')
        self.assertEqual([v['number'] for v in here['verses']],list(range(1,25)))
        self.assertEqual(bases['herekall-lever-fredlaus']['measures'][3][3][1],1)
        self.assertFalse(source.blocked_songs)
