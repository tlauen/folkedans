import json
import re
from html.parser import HTMLParser
from pathlib import Path
import struct
import sys
import tempfile
import unittest
from bs4 import BeautifulSoup
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from delingsmetadata import add_metadata, metadata_for, verify_images, IMAGES

ROOT = Path(__file__).resolve().parents[1]


class SharingTests(unittest.TestCase):
    def test_kvar_oppskrift_far_eige_kort(self):
        first = metadata_for('ballade/agnete_og_havmannen/oppskrift1/index.html', 'Agnete', ROOT)
        second = metadata_for('ballade/agnete_og_havmannen/oppskrift2/index.html', 'Agnete', ROOT)
        self.assertEqual(first['title'], 'Agnete og havmannen – oppskrift 1')
        self.assertNotEqual(first['title'], second['title'])
        self.assertIn('BIN 0443', first['description'])
        self.assertIn('1857', first['description'])
        self.assertEqual(first['url'], 'https://folkedans.net/ballade/agnete_og_havmannen/oppskrift1/')
        self.assertTrue(first['image'].endswith('/balladearkivet-v1.png'))

    def test_song_metadata_kjem_fra_songkjelda(self):
        song = metadata_for('song/kark/index.html', 'Gamal tittel', ROOT)
        self.assertEqual(song['title'], 'Soga om Kark')
        self.assertIn('Fiskvik, Sæmund (1974)', song['description'])
        self.assertTrue(song['image'].endswith('/songar-v1.png'))

    def test_felles_sider_og_register_har_meiningsfulle_titlar(self):
        self.assertEqual(metadata_for('index.html', 'Folkedans.net', ROOT)['url'], 'https://folkedans.net/')
        archive = metadata_for('ballade/index.html', 'Balladearkivet', ROOT)
        self.assertEqual(archive['description'], 'Norske balladetekstar, oppskrifter og kjeldeopplysingar.')
        self.assertEqual(metadata_for('ballade/geografi/index.html', 'Gamal', ROOT)['title'], 'Kvar vart balladane skrivne opp?')
        self.assertTrue(metadata_for('om/index.html', 'Om', ROOT)['image'].endswith('/folkedans-v1.png'))

    def test_metadata_er_i_head_og_kroppen_er_urort(self):
        html = '<!doctype html><html lang="nn"><head><title>Prøve – folkedans.net</title><meta name="description" content="Gamal"><meta property="og:title" content="Gamal"><link rel="canonical" href="/"></head><body><main><h1>Prøve</h1><p>Kjeldetekst<br>med <b>formatering</b>.</p></main></body></html>'
        result = add_metadata(html, 'om/index.html', ROOT)
        doc = BeautifulSoup(result, 'html.parser')
        self.assertEqual(str(doc.body), str(BeautifulSoup(html, 'html.parser').body))
        for selector in ['meta[name="description"]', 'meta[property="og:title"]', 'link[rel="canonical"]']:
            self.assertEqual(len(doc.head.select(selector)), 1)
        self.assertEqual(doc.select_one('meta[name="twitter:card"]')['content'], 'summary_large_image')
        self.assertEqual(add_metadata(result, 'om/index.html', ROOT), result)

    def test_kjeldetittel_kan_ikkje_bryte_ut_av_metadata(self):
        title = 'Namn " og <img src=x onerror=alert(1)> & teikn'
        html = '<html><head><title>Trygg tittel</title></head><body>Urørt</body></html>'
        # Ukjend side brukar tittelen frå HEAD; title-elementet er råtekst i HTML.
        html = html.replace('Trygg tittel', title.replace('&', '&amp;').replace('<', '&lt;'))
        doc = BeautifulSoup(add_metadata(html, 'prøve.html', ROOT), 'html.parser')
        self.assertFalse(doc.find('img'))
        self.assertEqual(doc.select_one('meta[property="og:title"]')['content'], title)
        self.assertEqual(doc.body.get_text(), 'Urørt')

    def test_korte_vidaresendingar_bevarer_funksjonen(self):
        raw = '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/innhald/"><link rel="canonical" href="/innhald/"><title>Vidare</title>'
        result = add_metadata(raw, 'innhald/index.html', ROOT)
        doc = BeautifulSoup(result, 'html.parser')
        self.assertEqual(doc.head.select_one('meta[http-equiv="refresh"]')['content'], '0; url=/innhald/')
        self.assertEqual(doc.select_one('meta[property="og:url"]')['content'], 'https://folkedans.net/innhald/')
        self.assertEqual(add_metadata(result, 'innhald/index.html', ROOT), result)

    def test_delingsbileta_er_lokale_png_i_rett_storleik(self):
        verify_images(ROOT)
        for filename, alt in IMAGES.values():
            self.assertTrue(alt)
            data = (ROOT / 'bilete/deling' / filename).read_bytes()
            self.assertEqual(struct.unpack('>II', data[16:24]), (1200, 630))

    def test_framsidene_har_delingsdata(self):
        class Head(HTMLParser):
            def __init__(self):
                super().__init__()
                self.meta = {}
                self.canonical = []
            def handle_starttag(self, tag, attrs):
                a = dict(attrs)
                if tag == 'meta':
                    key = a.get('property') or a.get('name')
                    if key:
                        self.meta.setdefault(key, []).append(a.get('content', ''))
                if tag == 'link' and a.get('rel') == 'canonical':
                    self.canonical.append(a.get('href'))
        pages = {'index.html': '/', 'ballade/index.html': '/ballade/'}
        for page, canonical in pages.items():
            html = (ROOT / page).read_text()
            head = re.search(r'<head\b[^>]*>(.*?)</head>', html, re.I | re.S)
            self.assertIsNotNone(head, page)
            scan = Head()
            scan.feed(head[1])
            for key in ('og:title', 'og:description', 'og:image', 'og:image:alt', 'og:url', 'description', 'twitter:card'):
                self.assertEqual(len(scan.meta.get(key, [])), 1, (page, key))
                self.assertTrue(scan.meta[key][0], (page, key))
            expected = 'https://folkedans.net' + canonical
            self.assertEqual(scan.meta['og:url'], [expected], page)
            self.assertEqual(scan.canonical, [expected], page)
            self.assertTrue(scan.meta['og:image'][0].startswith('https://folkedans.net/bilete/deling/'), page)
            self.assertEqual(scan.meta['og:image:width'], ['1200'], page)
            self.assertEqual(scan.meta['og:image:height'], ['630'], page)

    def test_ugyldig_sidesti_blir_avvist(self):
        with self.assertRaises(ValueError):
            metadata_for('../utanfor.html', 'Tittel', ROOT)


if __name__ == '__main__':
    unittest.main()
