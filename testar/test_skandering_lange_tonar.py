"""Regresjon for lange, bundne tonar i Jomfruva Ingebjør."""
import json
import runpy
from copy import deepcopy
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'verktoy'))
from songdansskandering import compile_song
from bygg_melodiar import midi


class LangeSkanderingstonar(unittest.TestCase):
    def test_explicit_shortening_and_omission_keep_the_following_notes(self):
        base=dict(id='test',tempo=100,beat_unit=1,measures=[[['C4',2],['D4',1]]],lyrics=[['ein','to']])
        source=dict(boundaries=[0,3],verses=[dict(number=1,page=1),
                    dict(number=2,page=1,lines=['ein:q to:q'],extensions=[dict(at=0,extra=-1)])])
        result=compile_song(source,base)
        self.assertEqual([(e['midi'],e['duration']) for e in result['events'][2:]],[(60,1),(62,1)])
        source['verses'][1].update(lines=['ein:h'],extensions=[dict(at=2,extra=-1)])
        result=compile_song(source,base)
        self.assertEqual([(e['midi'],e['duration']) for e in result['events'][2:]],[(60,2)])
        source['verses'][1]['extensions']=[dict(at=0,extra=-3)]
        with self.assertRaisesRegex(ValueError,'forkorting'):
            compile_song(source,base)

    def test_bunden_femslagsnote_held_tonen_utan_nytt_anslag(self):
        bases = json.loads((ROOT / 'notar/songdansar.json').read_text())['tracks']
        base = next(t for t in bases if t['id'] == 'jomfruva-ingebjor')
        source = deepcopy(next(t for t in runpy.run_path(str(ROOT / 'notar/skandering-songdansar.py'))['songs'] if t['id'] == 'jomfruva-ingebjor'))
        source['verses'] = source['verses'][:1]
        karaoke = compile_song(source, base)
        held = [e for e in karaoke['events'] if 43 <= e['start'] < 48]
        self.assertEqual(len(held), 1)
        self.assertEqual(held[0]['midi'], midi('E4'))
        self.assertEqual(held[0]['duration'], 5)
        self.assertEqual(karaoke['duration'], 69)
        self.assertEqual(karaoke['verses'][0]['lines'][3]['tokens'][-2]['text'], 'gror.')


if __name__ == '__main__':
    unittest.main()
