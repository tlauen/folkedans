"""Coverage and source integrity of the per-verse comparison windows."""
import copy
import hashlib
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'verktoy'))
from skanderingsutsnitt import attach_source_crops, source_crops


class SourceCrops(unittest.TestCase):
    def test_every_published_verse_and_variant_has_its_own_comparison(self):
        entries = source_crops(ROOT)
        covered = set()
        for path in (ROOT/'melodi').glob('*/heile-songen/**/vers.json'):
            group = json.loads(path.read_text())
            for verse in group['karaoke']['verses']:
                key = (group['id'], str(verse['number']))
                self.assertEqual(verse['source_crops'], entries[key[0]][key[1]], str(path))
                covered.add(key)
        self.assertEqual(covered, {(s, n) for s, vs in entries.items() for n in vs})

    def test_original_images_are_unchanged(self):
        manifest = json.loads((ROOT/'notar/skandering-utsnitt.json').read_text())
        for source, info in manifest['images'].items():
            self.assertEqual(hashlib.sha256((ROOT/source.lstrip('/')).read_bytes()).hexdigest(), info['sha256'], source)

    def test_missing_verse_is_a_build_error_instead_of_a_full_page_fallback(self):
        group = {'id': 'roland-og-magnus-kongjen', 'karaoke': {'verses': [{'number': 999}]}}
        with self.assertRaisesRegex(ValueError, 'Manglar versvist kjeldeutsnitt'):
            attach_source_crops(ROOT, group)

    def test_comparison_metadata_does_not_change_audio_or_feedback(self):
        group = json.loads((ROOT/'melodi/roland-og-magnus-kongjen/heile-songen/vers.json').read_text())
        before = copy.deepcopy(group)
        for verse in before['karaoke']['verses']:
            verse.pop('source_crops', None)
        attach_source_crops(ROOT, group)
        for verse in group['karaoke']['verses']:
            verse.pop('source_crops')
        self.assertEqual(group, before)

    def test_column_continuation_and_unprinted_verses_are_explicit(self):
        entries = source_crops(ROOT)
        self.assertEqual(len(entries['terningspelet']['18']), 2)
        for n in range(7, 12):
            self.assertIn('ikkje ut vers 7–11', entries['tre-sma-moyar'][str(n)][0]['note'])
