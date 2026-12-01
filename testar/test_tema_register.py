"""Kontroller at moderniseringa bevarer heile det historiske temahierarkiet."""
import json
from pathlib import Path
import sys
import unittest
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'verktoy'))
from tema_register import topics, render_topics


class ThemeRegisterTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = BeautifulSoup((ROOT / 'ballade/arkiv/lister/tema_titler/tsb_tema.html').read_text(), 'html.parser')
        cls.routes = json.loads((ROOT / 'ballade/urlar.json').read_text())
        cls.groups = topics(cls.source, cls.routes)

    def test_every_named_source_link_is_preserved_once(self):
        expected = []
        for link in self.source.select('ul a[href]'):
            if link.get_text(strip=True):
                path = 'lister/tema_titler/' + link['href']
                expected.append((link.get_text(' ', strip=True), '/ballade/' + self.routes[path] + '/'))
        def flatten(nodes):
            entries = []
            for node in nodes:
                entries.append((node['name'], node['url']))
                entries.extend(flatten(node['children']))
            return entries
        self.assertEqual(flatten(self.groups), expected)

    def test_empty_source_levels_remain_under_riddarballadar(self):
        self.assertEqual([g['letter'] for g in self.groups], list('ABCDEF'))
        self.assertEqual([n['name'] for n in self.groups[3]['children']], [
            'Kjærleik', 'Voldeleg frieri', 'Tilhøve mellom ektefolk', 'Diverse erotiske motiv',
            'Riddarballadar utan kjærleik', 'Novellistiske balladar'])
        self.assertEqual(self.groups[4]['children'][0]['children'][0]['children'][0]['name'], 'Kappestrid')

    def test_homepage_reuses_topics_with_local_anchors_and_closed_groups(self):
        doc = BeautifulSoup(render_topics(self.source, self.routes, homepage=True), 'html.parser')
        self.assertFalse(doc.select('h1, details[open]'))
        self.assertEqual(len(doc.select('summary h3')), 5)
        self.assertEqual(doc.select_one('.tema-snarvegar a')['href'], '/ballade/#tema-a')
        self.assertEqual(doc.select_one('.tema-heile')['href'], '/ballade/tema/')
        standalone = BeautifulSoup(render_topics(self.source, self.routes), 'html.parser')
        self.assertEqual([a['href'] for a in doc.select('.tema-grupper a')],
                         [a['href'] for a in standalone.select('.tema-grupper a')])

    def test_static_controls_and_historical_link_targets(self):
        doc = BeautifulSoup(render_topics(self.source, self.routes), 'html.parser')
        self.assertEqual(len(doc.select('details')), 5)
        self.assertTrue(doc.select_one('#tema-a').has_attr('open'))
        self.assertEqual(doc.select_one('#tema-c').name, 'h2')
        self.assertEqual(len(doc.select('#tema-c a')), 1)
        self.assertEqual(doc.select_one('#tema-c').find_next_sibling()['id'], 'tema-d')
        self.assertEqual(len(doc.select('.tema-snarvegar a')), 6)
        self.assertTrue(doc.select_one('.tema-opne-alle').has_attr('hidden'))
        self.assertFalse(doc.select('a[href*="000_000"]'))
        for link in doc.select('.tema-grupper a'):
            self.assertTrue((ROOT / link['href'].lstrip('/') / 'index.html').is_file(), link['href'])


if __name__ == '__main__':
    unittest.main()
