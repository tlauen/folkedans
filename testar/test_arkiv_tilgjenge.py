import json
import re
import sys
from pathlib import Path
import unittest
from bs4 import BeautifulSoup
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from arkiv_tilgjenge import prepare, language

ROOT = Path(__file__).resolve().parents[1]


class AccessibilityTests(unittest.TestCase):
    def test_versoppsett_bevarer_tekst_og_linjeskift(self):
        doc = BeautifulSoup('<table>Oppskrift<tr><td>1.</td><td>Første<br>andre <sup>1</sup></td></tr></table><p>Merknad</p>', 'html.parser')
        before = doc.get_text()
        row = prepare(doc, 'tekster_html/a/a004_001.html', 'Vise')
        self.assertEqual(row['tables'], ['oppsett'])
        self.assertEqual(doc.table['role'], 'presentation')
        self.assertEqual(doc.get_text(), before)
        self.assertEqual(len(doc.find_all('br')), 1)
        self.assertEqual(len(doc.find_all('sup')), 1)
        self.assertEqual(row['language'], '')

    def test_feilnestla_register_blir_ein_flat_datatabell(self):
        doc = BeautifulSoup('<table><tr><td>TITTEL</td><td>OPPSKRIFTER</td><td>TSB-NUMMER</td></tr><tr><td> <tr><td colspan="2"><h2>A</h2></td></tr><tr><td lang="sv">En visa</td><td>2 oppskrifter</td><td>A004</td></tr></table>', 'html.parser')
        before = re.sub(r'\s+', ' ', doc.get_text(' ', strip=True)).strip()
        prepare(doc, 'lister/tsbtitler.html', 'Register')
        self.assertEqual(len(doc.select('thead th[scope="col"]')), 3)
        self.assertEqual(len(doc.select('tbody th[scope="row"]')), 1)
        self.assertEqual(doc.select_one('tbody th')['lang'], 'sv')
        self.assertEqual(doc.select_one('td[colspan]')['colspan'], '3')
        self.assertFalse(doc.select('tr tr'))
        for tag in doc.select('[data-tilgjenge-tillegg]'):
            tag.decompose()
        self.assertEqual(re.sub(r'\s+', ' ', doc.get_text(' ', strip=True)).strip(), before)

    def test_oppskriftsliste_har_tydelege_headerar(self):
        doc = BeautifulSoup('<table><tr><td><a>Oppskrift 1</a></td><td lang="nb">Opptegnet 1850</td></tr></table>', 'html.parser')
        prepare(doc, 'lister/alfa_titler/tittel_1.html', 'Vise')
        self.assertEqual([t.get_text() for t in doc.select('thead th')], ['Oppskrift', 'Kjeldeopplysningar'])
        self.assertEqual(doc.select_one('tbody td')['lang'], 'nb')
        self.assertEqual(doc.select_one('tbody th')['lang'], 'nn')

    def test_sprak_blir_bevart_og_ikkje_gjetta(self):
        doc = BeautifulSoup('<html><body><p lang="en-GB">A ballad</p><p lang="nb-NO">En ballade</p></body></html>', 'html.parser')
        row = prepare(doc, 'ballader_om_ball_eng/om_ballader_eng.html', 'Artikkel')
        self.assertEqual(row['declaredLanguages'], ['en-GB', 'nb-NO'])
        self.assertEqual([p['lang'] for p in doc.find_all('p')], ['en-GB', 'nb-NO'])
        self.assertEqual(language(doc, row['path']), '')
        self.assertEqual(language(BeautifulSoup('<html lang="nb"></html>', 'html.parser'), 'tekst.html'), 'nb')
        self.assertEqual(language(doc, 'lister/alfatitler.html'), 'nn')

    def test_ukjend_tabell_blir_ikkje_stilletiande_merkt_som_oppsett(self):
        with self.assertRaisesRegex(ValueError, 'klassifisering'):
            prepare(BeautifulSoup('<table><tr><td>Data</td></tr></table>', 'html.parser'), 'ny_artikkel.html', 'Ny')

    def test_heile_arkivet_er_med_i_gjennomgangen(self):
        path = ROOT / 'ballade/tilgjenge-oversyn.json'
        if not path.exists():
            self.skipTest('Nybygginga er ikkje ferdig')
        report = json.loads(path.read_text())
        routes = json.loads((ROOT / 'ballade/urlar.json').read_text())
        expected = {p for p in routes if not p.endswith('_fnote.html')}
        self.assertEqual({r['path'] for r in report['records']}, expected)
        self.assertEqual(report['sources'], len(expected))
        self.assertEqual(report['tables']['oppsett'], 3716)
        self.assertEqual(report['tables']['register-2'], 1402)
        self.assertEqual(report['tables']['register-3'], 177)
        for row in report['records']:
            if row['path'].startswith('tekster_html/'):
                self.assertEqual(row['language'], '')
                self.assertEqual(row['tables'], ['oppsett'])


if __name__ == '__main__':
    unittest.main()
