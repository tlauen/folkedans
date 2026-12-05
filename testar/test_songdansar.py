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
        self.assertEqual(count,355)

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
