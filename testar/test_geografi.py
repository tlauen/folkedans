from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'verktoy'))
from geografi import classify, collect


class GeographyTests(unittest.TestCase):
    def test_explicit_county_and_typographic_variants(self):
        self.assertEqual(classify('Bö, Telemark.'), ('Telemark', 'Bø'))
        self.assertEqual(classify('Skafsaa, Mo, Telemark'), ('Telemark', 'Skafså, Mo'))
        self.assertEqual(classify('Bykle, A.- Agder'), ('Aust-Agder', 'Bykle'))
        self.assertEqual(classify('Lårdal, Tel.'), ('Telemark', 'Lårdal'))
        self.assertEqual(classify('Sogn og Fjordane'), ('Sogn og Fjordane', 'Utan nærare stad'))
        self.assertEqual(classify('Nordmøre, Møre og Romsdal'), ('Møre og Romsdal', 'Nordmøre'))

    def test_never_guesses_a_county_for_unqualified_place_names(self):
        self.assertEqual(classify('Mo'), ('Stader utan oppgitt fylke eller område', 'Mo'))
        self.assertEqual(classify('Seljord'), ('Stader utan oppgitt fylke eller område', 'Seljord'))
        self.assertEqual(classify('Bygland, Setesdal'), ('Setesdal', 'Bygland'))

    def test_unknown_and_uncertain_sources_stay_separate(self):
        for raw in ['', 'uten lokalitet', 'ukjent.', 'urten lokalisering']:
            self.assertEqual(classify(raw)[0], 'Ukjend stad')
        for raw in ['Mo?, Telemark', 'Seljord eller Grungedal, Telemark',
                    'Tjøme el. Lista', 'Oppland og Buskerud',
                    'Bykle, Aust-Agder og Grungedal, Telemark', 'uten lokalitet / Værdalen']:
            self.assertEqual(classify(raw)[0], 'Usikre eller samansette stadopplysningar', raw)
        self.assertEqual(classify('uten lokalitet, Telemark'), ('Telemark', 'Utan nærare stad'))

    def test_every_source_occurs_once_and_original_place_is_preserved(self):
        rows = collect(ROOT)
        sources = {path.relative_to(ROOT / 'ballade/arkiv').as_posix()
                   for path in (ROOT / 'ballade/arkiv/tekster_html').rglob('*.html') if not path.stem.endswith('_fnote')}
        self.assertEqual({row['source'] for row in rows}, sources)
        self.assertEqual(len(rows), len(sources))
        self.assertEqual(len({row['geo_url'] for row in rows}), len({(row['region'], row['local']) for row in rows}))
        sample = next(row for row in rows if row['source'] == 'tekster_html/a/a047_008.html')
        self.assertEqual(sample['raw'], 'Kviteseid, Telemark')
        self.assertEqual(sample['region'], 'Telemark')
        self.assertEqual(sample['url'], '/ballade/agnete_og_havmannen/oppskrift1/')

    def test_empty_and_colliding_place_slugs_cannot_overwrite_other_pages(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            archive = root / 'ballade/arkiv'
            (archive / 'tekster_html/a').mkdir(parents=True)
            routes, parents = {'liste.html': 'vise'}, {}
            for i, place in enumerate(['?', 'Å, Telemark', 'A, Telemark'], 1):
                source = f'tekster_html/a/a001_{i:03}.html'
                (archive / source).write_text('<stad>' + place + '</stad>')
                routes[source] = f'vise/oppskrift{i}'
                parents[source] = [{'title': 'Vise', 'path': 'liste.html'}]
            rows = collect(root, routes, parents)
            self.assertEqual(len({row['geo_url'] for row in rows}), 3)
            self.assertTrue(all('//' not in row['geo_url'] for row in rows))

    def test_generated_register_covers_all_records_without_duplicates(self):
        class Sources(HTMLParser):
            def __init__(self):
                super().__init__()
                self.sources = []
            def handle_starttag(self, tag, attrs):
                for key, value in attrs:
                    if key == 'data-oppskrift':
                        self.sources.append(value)
        pages = list((ROOT / 'ballade/geografi').rglob('index.html'))
        self.assertTrue(pages, 'Bygg registeret før du køyrer testane')
        found = []
        for page in pages:
            parser = Sources()
            parser.feed(page.read_text())
            found.extend(parser.sources)
        rows = collect(ROOT)
        self.assertEqual(Counter(found), Counter(row['source'] for row in rows))
        overview = json.loads((ROOT / 'ballade/geografi/oversyn.json').read_text())
        self.assertEqual(overview['total'], len(rows))
        self.assertEqual(sum(region['count'] for region in overview['regions']), len(rows))


if __name__ == '__main__':
    unittest.main()
