"""Originalfiler og kjeldemetadata skal kunne kontrollerast uavhengig av visinga."""
from hashlib import sha256
from pathlib import Path
import json
import unittest
ROOT=Path(__file__).resolve().parents[1]

class AudioTest(unittest.TestCase):
    def test_originals_and_metadata(self):
        data=json.loads((ROOT/'redaksjon/data/lydopptak.json').read_text())
        self.assertEqual(len(data['recordings']),102)
        self.assertEqual(len({r['id'] for r in data['recordings']}),102)
        for r in data['recordings']:
            file=ROOT/r['file_path']
            self.assertTrue(file.is_relative_to(ROOT/'lydopptak/telemark'))
            self.assertEqual(file.stat().st_size,r['bytes'])
            self.assertEqual(sha256(file.read_bytes()).hexdigest(),r['sha256'])
            self.assertTrue(r['source_url'].startswith('https://folkemusikkarkivet.net/'))
            self.assertRegex(r['tsb'],r'^[A-F][0-9]{3}$')
        signelita=[r for r in data['recordings'] if r['tsb']=='D294']
        self.assertEqual(len(signelita),2)
        self.assertEqual({r['singer'] for r in signelita},{'Anne Tjønn','Aaste Tinnes'})

    def test_audio_only_is_not_a_text_recipe(self):
        records=json.loads((ROOT/'ballade/sok-oppskrifter.json').read_text())
        self.assertFalse(any(r['tsb']=='D294' for r in records))
        ballads=json.loads((ROOT/'redaksjon/data/lydballadar.json').read_text())
        self.assertEqual([b['title'] for b in ballads if b.get('audio_only')],['Signelita'])

if __name__=='__main__':unittest.main()
