from pathlib import Path
import sys
import unittest
from bs4 import BeautifulSoup
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from delingsmetadata import add_metadata, archive_template, FRAMSIDER, ARKIVOMTALE
ROOT = Path(__file__).resolve().parents[1]


class SharingTests(unittest.TestCase):
    def test_framsidene_har_onskt_omtale_utan_bilete(self):
        for page, (_, description, _) in FRAMSIDER.items():
            html = (ROOT / page).read_text()
            doc = BeautifulSoup(html, 'html.parser')
            for selector in ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']:
                self.assertEqual(len(doc.select(selector)), 1)
                self.assertEqual(doc.select_one(selector)['content'], description)
            self.assertFalse(doc.select('meta[property^="og:image"], meta[name^="twitter:image"]'))
            self.assertEqual(add_metadata(html, page), html)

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
