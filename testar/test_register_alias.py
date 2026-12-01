"""Alle inngangar til same ballade skal bruke den fullstendige balladesida."""
import json
import sys
import unittest
from pathlib import Path
from bs4 import BeautifulSoup
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from ballade_register_alias import register_aliases
ROOT = Path(__file__).resolve().parents[1]

class RegisterAliasTest(unittest.TestCase):
    def test_all_register_copies_use_the_canonical_page(self):
        data = json.loads((ROOT / 'ballade/sok.json').read_text())
        routes = json.loads((ROOT / 'ballade/urlar.json').read_text())
        aliases = register_aliases(ROOT / 'ballade/arkiv', data['titles'])
        self.assertEqual(aliases['lister/tsb_titler/variantar_a047.html'], 'lister/alfa_titler/tittel_1.html')
        self.assertEqual(len(aliases), 787)
        for source, target in aliases.items():
            self.assertEqual(routes[source], routes[target], source)
        for page in ['tsb', 'alfabetisk', 'tema', 'gruppe/naturmytiske', 'gruppe/legendeviser', 'gruppe/historiske', 'gruppe/riddarballadar', 'gruppe/kjempe_og_trollballadar', 'gruppe/skjemteballadar']:
            doc = BeautifulSoup((ROOT / 'ballade' / page / 'index.html').read_text(), 'html.parser')
            for a in doc.select('a[href]'):
                # Berre eintydige kopiar blir slått saman; andre lister står att.
                for source in aliases:
                    self.assertNotEqual(a['href'], '/ballade/register/' + source.removesuffix('.html') + '/', page)
                if 'variantar_a047' in a['href']:
                    self.fail(page + ' lenkjer til gamal A047-kopi')
        old = ROOT / 'ballade/register/lister/tsb_titler/variantar_a047/index.html'
        self.assertIn('location.replace("/ballade/agnete_og_havmannen/"', old.read_text())
        doc = BeautifulSoup((ROOT / 'ballade/agnete_og_havmannen/index.html').read_text(), 'html.parser')
        self.assertIsNotNone(doc.select_one('[data-lyd-tsb="A047"]'))

    def test_historical_tsb_mismatches_are_not_silently_merged(self):
        data = json.loads((ROOT / 'ballade/sok.json').read_text())
        aliases = register_aliases(ROOT / 'ballade/arkiv', data['titles'])
        for code in ['f020','f033','f046']:
            self.assertNotIn('lister/tsb_titler/variantar_' + code + '.html', aliases)
