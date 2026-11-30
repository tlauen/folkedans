from pathlib import Path
import sys
import unittest
from bs4 import BeautifulSoup
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from delingsmetadata import add_metadata, archive_template, FRAMSIDER, ARKIVOMTALE, add_share_image
ROOT = Path(__file__).resolve().parents[1]


class SharingTests(unittest.TestCase):
    def test_framsidene_har_onskt_omtale_og_valt_bilete(self):
        for page, (_, description, _) in FRAMSIDER.items():
            html = (ROOT / page).read_text()
            doc = BeautifulSoup(html, 'html.parser')
            for selector in ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']:
                self.assertEqual(len(doc.select(selector)), 1)
                self.assertEqual(doc.select_one(selector)['content'], description)
            expected = 'lenkebilete-ballade.png' if page.startswith('ballade/') else 'lenkebilete-folkedans-net.png'
            self.assertTrue(doc.select_one('meta[property="og:image"]')['content'].endswith(expected))
            self.assertEqual(add_share_image(add_metadata(html, page), page), html)

    def test_arkivsidemalen_arvar_ikkje_delingskortet(self):
        original = '<head>\n  <title>Balladearkivet – folkedans.net</title>\n' + f'  <meta name="description" content="{ARKIVOMTALE}">\n' + '</head><body>Arkivtekst</body>'
        frontpage = add_metadata(original, 'ballade/index.html')
        self.assertEqual(archive_template(frontpage), original)
        self.assertEqual(archive_template(original), original)

    def test_andre_sider_og_innhald_blir_bevarte(self):
        html = '<head><title>Test</title></head><body>Urørt innhald</body>'
        self.assertEqual(add_metadata(html, 'om/index.html'), html)
        result = add_metadata(html, 'index.html')
        self.assertEqual(result.split('</head>', 1)[1], html.split('</head>', 1)[1])

    def test_undersider_og_vidaresendingar_far_rett_bilete(self):
        html = '<head><title>Test</title></head><body>Urørt innhald</body>'
        for page, expected in [('ballade/agnete_og_havmannen/oppskrift1/index.html', 'ballade'),
                               ('ballade/geografi/index.html', 'ballade'),
                               ('ballade/agnete_og_havmannen/variant1/index.html', 'ballade'),
                               ('song/kark/index.html', 'folkedans-net'), ('om/index.html', 'folkedans-net')]:
            result = add_share_image(html, page)
            doc = BeautifulSoup(result, 'html.parser')
            self.assertTrue(doc.select_one('meta[property="og:image"]')['content'].endswith('lenkebilete-' + expected + '.png'))
            self.assertEqual(len(doc.select('meta[name="twitter:card"]')), 1)
            self.assertEqual(result.split('</head>', 1)[1], html.split('</head>', 1)[1])
            self.assertEqual(add_share_image(result, page), result)

    def test_arkivsidemal_tek_ikkje_med_biletblokka(self):
        html = '<head>\n  <title>Balladearkivet – folkedans.net</title>\n' + f'  <meta name="description" content="{ARKIVOMTALE}">\n' + '</head><body>Arkivtekst</body>'
        frontpage = add_share_image(add_metadata(html, 'ballade/index.html'), 'ballade/index.html')
        self.assertEqual(archive_template(frontpage), html)
