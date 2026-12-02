"""Framsideinnhald skal ikkje lekke inn i dei genererte oppskriftene."""
import json
from pathlib import Path
import sys
import unittest
from urllib.parse import urlencode
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'verktoy'))
from delingsmetadata import archive_template


class ContributionTests(unittest.TestCase):
    def test_archive_template_removes_the_whole_nested_homepage(self):
        front = (ROOT / 'ballade/index.html').read_text()
        template = BeautifulSoup(archive_template(front), 'html.parser')
        self.assertIsNone(template.select_one('#ballade-framside'))
        self.assertIsNone(template.select_one('.ballade-bidra'))
        self.assertIsNone(template.select_one('.ballade-om-materialet'))
        self.assertIsNotNone(template.select_one('#ballade-lesar'))
        self.assertIsNotNone(template.select_one('#ballade-sok'))
        self.assertEqual(len(BeautifulSoup(front, 'html.parser').select('.ballade-bidra')), 1)

    def test_every_transcription_has_one_contextual_contribution_box(self):
        rows = json.loads((ROOT / 'ballade/sok-oppskrifter.json').read_text())
        self.assertEqual(len(rows), 3714)
        for row in rows:
            html = (ROOT / row['url'].lstrip('/') / 'index.html').read_text()
            self.assertEqual(html.count('class="ballade-bidra"'), 1, row['url'])
            self.assertEqual(html.count('Bidra med kunnskapen din'), 1, row['url'])
            self.assertNotIn('id="bidrag-tittel"', html, row['url'])
            self.assertEqual(html.count('class="ballade-bidra-knapp"'), 1, row['url'])
            self.assertNotIn('tilbakemelding=1', html, row['url'])
            self.assertIn(urlencode({'oppskrift': row['url']}), html, row['url'])


if __name__ == '__main__':
    unittest.main()
