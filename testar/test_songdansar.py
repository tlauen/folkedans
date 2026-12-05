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
        self.assertEqual(count,331)

    def test_unclear_songs_have_originals_and_no_player(self):
        pending=json.loads((ROOT/'notar/avklaringar.json').read_text())
        self.assertEqual(len(pending),3)
        bases=json.loads((ROOT/'notar/songdansar.json').read_text())['tracks']
        for song in pending:
            self.assertFalse(any(t['id']==song['id'] for t in bases))
            self.assertTrue((ROOT/song['image']).is_file())
            self.assertTrue(song['issues'])
            self.assertFalse((ROOT/f'melodi/data/{song["id"]}.musicxml').exists())
