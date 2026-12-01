import sys
import tempfile
import unittest
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
from lag_pages import add_feedback_links, feedback_link


class PagesFeedbackLinkTests(unittest.TestCase):
    def test_feedback_link_targets_recipe_and_is_idempotent(self):
        source = (
            '<p class="ballade-bidra"><a class="ballade-bidra-knapp" '
            'href="https://folkedans-redaksjon.vercel.app/bidra?oppskrift=%2Fold">'
            'Føreslå ei endring</a><span>Hjelp oss.</span></p>'
        )
        updated = feedback_link(source, '/ballade/ei_ballade/oppskrift2/')
        self.assertIn('Meld feil på tittel eller TSB', updated)
        href = updated.split('Meld feil på tittel eller TSB')[0].rsplit('href="', 1)[1]
        query = parse_qs(urlsplit(unescape(href.rstrip('">'))).query)
        self.assertEqual(query['oppskrift'], ['/ballade/ei_ballade/oppskrift2/'])
        self.assertEqual(query['tilbakemelding'], ['1'])
        self.assertEqual(feedback_link(updated, '/ballade/ei_ballade/oppskrift2/'), updated)

    def test_staging_adds_link_to_existing_recipe_pages(self):
        with tempfile.TemporaryDirectory() as temporary:
            archive = Path(temporary) / "ballade"
            page = archive / "ei_ballade" / "oppskrift2" / "index.html"
            page.parent.mkdir(parents=True)
            page.write_text(
                '<p class="ballade-bidra"><a class="ballade-bidra-knapp" '
                'href="https://folkedans-redaksjon.vercel.app/bidra">'
                'Føreslå ei endring</a><span>Hjelp oss.</span></p>'
            )
            add_feedback_links(archive)
            updated = page.read_text()
            self.assertIn(
                "oppskrift=%2Fballade%2Fei_ballade%2Foppskrift2%2F",
                updated,
            )
            self.assertIn("tilbakemelding=1", updated)


if __name__ == '__main__':
    unittest.main()
