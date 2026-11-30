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
