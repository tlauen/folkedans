"""Publiser berre godkjende registerfelt; bevar originaltekst og gamle lenkjer."""
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'verktoy'))
from redaksjonelle_data import load, entity, apply_geography, register_entry, details_html, safe_path
from publiser_balladearkivet import validate


class EditorialDataTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / 'ballade/redaksjon').mkdir(parents=True)
        (self.root / 'verktoy').mkdir()
        self.row = {'url': '/ballade/test/oppskrift1/', 'raw': 'Aust - Telemark', 'local': 'Aust -', 'region': 'Telemark', 'geo_url': '/ballade/geografi/telemark/aust/', 'region_url': '/ballade/geografi/telemark/'}
        self.item = {'id': 'place-1', 'kind': 'place', 'label': 'Aust-Telemark', 'aliases': ['Aust - Telemark'], 'details': {'historiskOmrade': 'Telemark'}, 'active': True, 'merged_into': None, 'public_path': '/ballade/geografi/telemark/aust/'}
        self.data = {'schema_version': 1, 'entities': [self.item], 'links': [], 'decisions': [{'id': 'decision-1', 'entity_ids': ['place-1'], 'reason': 'Same distrikt', 'evidence': 'Dokumentert', 'credit': None}]}
        (self.root / 'verktoy/register_identitet.json').write_text(json.dumps({'records': {self.row['url']: {'place': 'place-1'}}}))
        self.save()

    def save(self):
        load.cache_clear()
        (self.root / 'ballade/redaksjon/data.json').write_text(json.dumps(self.data))

    def tearDown(self):
        load.cache_clear()
        self.temp.cleanup()

    def test_edit_changes_register_but_preserves_source_text(self):
        apply_geography(self.root, [self.row])
        self.assertEqual(self.row['local'], 'Aust-Telemark')
        self.assertEqual(self.row['raw'], 'Aust - Telemark')
        self.assertEqual(self.row['geo_url'], '/ballade/geografi/telemark/aust/')

    def test_explicit_link_moves_record_to_merged_place(self):
        target = {**self.item, 'id': 'target', 'label': 'Austad', 'public_path': '/ballade/geografi/redigert/austad_target/', 'details': {'dagensKommune': 'Bygland', 'historiskFylke': 'Aust-Agder'}}
        self.data['entities'].append(target)
        self.data['links'] = [{'record_url': self.row['url'], 'role': 'place', 'entity_id': 'target'}]
        self.save()
        apply_geography(self.root, [self.row])
        self.assertEqual(self.row['local'], 'Austad')
        self.assertEqual(self.row['region'], 'Aust-Agder')
        self.assertEqual(self.row['_original_geo_url'], '/ballade/geografi/telemark/aust/')

    def test_public_html_is_escaped_and_credit_requires_exported_consent(self):
        self.item['details']['merknad'] = '<script>danger()</script>'
        self.data['decisions'][0]['credit'] = 'Samtykt namn'
        self.save()
        html = details_html(self.root, self.row, 'place')
        self.assertIn('&lt;script&gt;', html)
        self.assertNotIn('<script>', html)
        self.assertIn('Samtykt namn', html)

    def test_publication_rejects_private_fields_and_bad_paths(self):
        validate(self.data)
        self.data['decisions'][0]['contact_email'] = 'private@example.org'
        with self.assertRaises(ValueError):
            validate(self.data)
        for path in ['/index.html', '/ballade/../admin/', '/ballade//evil/', '/ballade/test/?x=1']:
            with self.assertRaises(ValueError):
                safe_path(path)

    def test_identity_map_covers_every_record_and_role(self):
        mapping=json.loads((ROOT/'verktoy/register_identitet.json').read_text())['records']
        records=json.loads((ROOT/'ballade/sok-oppskrifter.json').read_text())
        self.assertEqual(set(mapping),{r['url'] for r in records})
        for roles in mapping.values():
            self.assertEqual(set(roles),{'place','source','collector','singer'})
            self.assertTrue(all(len(ident)==24 for ident in roles.values()))

    def test_without_published_data_fallback_is_unchanged(self):
        (self.root / 'ballade/redaksjon/data.json').unlink()
        load.cache_clear()
        fallback = ('Original', '/ballade/songarar/original/')
        self.assertEqual(register_entry(self.root, self.row, 'singer', fallback), fallback)


if __name__ == '__main__':
    unittest.main()
