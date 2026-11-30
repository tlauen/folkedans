import sys
import json
import re
from collections import Counter
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from personregister import entry, source_group, collector_entry, COLLECTOR_ALIASES, COLLECTOR_EVIDENCE
from geografi import field


class RegisterTest(unittest.TestCase):
    def test_personar_blir_ikkje_gjetta(self):
        self.assertNotEqual(entry('collector', 'S. Bugge'), entry('collector', 'Sophus Bugge'))
        self.assertNotEqual(entry('singer', 'Anne Li og Liv Huse'), entry('singer', 'Anne Li'))
        self.assertNotEqual(entry('singer', 'Anne'), entry('singer', 'Ånne'))

    def test_dokumenterte_alias_og_kjeldegrunnlag(self):
        root = Path(__file__).resolve().parents[1]
        text = (root / 'ballade/arkiv' / COLLECTOR_EVIDENCE).read_text()
        notes = (root / 'ballade/arkiv' / COLLECTOR_EVIDENCE.replace('.html', '_fnote.html')).read_text()
        self.assertEqual(field(text, 'samlar'), 'Sophus Bugge')
        self.assertIn('S. Bugge', field(notes, 'signatur'))
        for alias in COLLECTOR_ALIASES:
            self.assertEqual(collector_entry(alias), collector_entry('Sophus Bugge'))
            self.assertTrue((root / entry('collector', alias)[1].lstrip('/') / 'index.html').exists())
        self.assertNotEqual(collector_entry('Sophus Bugge?'), collector_entry('Sophus Bugge'))
        self.assertNotEqual(collector_entry('Sophus Bugge / Olav Glasberg'), collector_entry('Sophus Bugge'))

    def test_alle_oppskrifter_er_med_ein_gong(self):
        root = Path(__file__).resolve().parents[1]
        registry = root / 'ballade/personregister.json'
        if not registry.exists():
            self.skipTest('Registeret er ikkje bygd enno')
        data = json.loads(registry.read_text())
        for role, entries in data['registers'].items():
            self.assertEqual(sum(item['count'] for item in entries), data['total'], role)
            sources = Counter()
            for item in entries:
                html = (root / item['url'].lstrip('/') / 'index.html').read_text()
                found = re.findall(r'data-oppskrift="([^"]+)"', html)
                self.assertEqual(len(found), item['count'], item['url'])
                sources.update(found)
            self.assertEqual(len(sources), data['total'], role)
            self.assertTrue(all(count == 1 for count in sources.values()), role)

    def test_primarkjelde_for_kopi(self):
        self.assertEqual(source_group('TFM R. Berge CCLX, s160 (NFS, kopi)'), 'TFM – R. Berge')
        self.assertEqual(source_group('NFS Jørgen Moe 8, 12'), 'NFS – J. Moe')
        self.assertEqual(source_group('NFS Moltke Moe 8, 12'), 'NFS – M. Moe')
        self.assertEqual(source_group('Prenta i Gamle Norske Folkeviser s. 15'), 'Gamle Norske Folkeviser')
        self.assertEqual(source_group(''), 'Ikkje oppgitt')


if __name__ == '__main__':
    unittest.main()
