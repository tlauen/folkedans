import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from bygg_balladesok import date_period, text_content

ROOT = Path(__file__).resolve().parents[1]


class SearchIndexTests(unittest.TestCase):
    def test_berre_eintydig_datering(self):
        for raw in ['1856', '1840-åra', '1890-årene']:
            self.assertEqual(date_period(raw), '1800')
        for raw in ['ca. 1850', '1856 eller 1857', 'før 1850', 'udatert', '', '1850?', '1850–1910']:
            self.assertEqual(date_period(raw), 'uavklart')

    def test_ukjende_element_og_merknader_blir_sokbare(self):
        text, refrain = text_content('<html><head><title>Ikkje innhald</title></head><body><table><tr><td>1.</td><td>Linje <NAMNM>Åse</NAMNM><br>neste <REFENG>Hei hå</REFENG></td></tr></table>Ekstra <SIGNATUR>NFS 123</SIGNATUR></body></html>')
        for word in ['Åse', 'neste', 'Ekstra', 'NFS 123']:
            self.assertIn(word, text)
        self.assertNotIn('Ikkje innhald', text)
        self.assertEqual(refrain, 'Hei hå')

    def test_nye_adresser_og_vidaresending_fra_alle_gamle(self):
        routes = json.loads((ROOT / 'ballade/urlar.json').read_text())
        manifest = json.loads((ROOT / 'ballade/genererte-sider.json').read_text())
        paths = {route for source, route in routes.items() if source.startswith('tekster_html/')}
        self.assertEqual(len(paths), 3714)
        for route in paths:
            self.assertRegex(route, r'/oppskrift[0-9]+$')
            old = route.replace('/oppskrift', '/variant')
            self.assertEqual(manifest['aliases'].get(old), route, old)
            html = (ROOT / 'ballade' / old / 'index.html').read_text()
            self.assertIn('location.search + location.hash', html)
            self.assertIn('rel="canonical" href="/ballade/' + route + '/"', html)

    def test_kjelde_og_songarfilter_folgjer_registera(self):
        rows = json.loads((ROOT / 'ballade/sok-oppskrifter.json').read_text())
        registers = json.loads((ROOT / 'ballade/personregister.json').read_text())['registers']
        for key, role in [('referenceGroup', 'reference'), ('singerGroup', 'singer')]:
            names = {entry['name'].casefold() for entry in registers[role]}
            self.assertTrue(all(row[key].casefold() in names for row in rows))

    def test_alle_oppskrifter_med_notar_og_stabile_lenkjer(self):
        rows = json.loads((ROOT / 'ballade/sok-oppskrifter.json').read_text())
        self.assertEqual(len(rows), 3714)
        self.assertEqual(len({r['bin'] for r in rows}), 3714)
        self.assertTrue(any(r['tsb'] == 'D061B' for r in rows))
        row = next(r for r in rows if r['bin'] == '0001')
        self.assertIn('Runinne', row['text'])
        self.assertIn('NFS M. B. Landstad 7, s. 1', row['text'])
        self.assertEqual(row['period'], '1800')
        for row in rows:
            self.assertTrue((ROOT / row['url'].lstrip('/') / 'index.html').is_file(), row['bin'])
            self.assertNotIn('<script', row['text'])


if __name__ == '__main__':
    unittest.main()
