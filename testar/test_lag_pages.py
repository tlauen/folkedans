import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from html import unescape
from io import StringIO
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'verktoy'))
import lag_pages
from lag_pages import add_feedback_links, feedback_link


class PagesFeedbackLinkTests(unittest.TestCase):
    def test_feedback_link_targets_recipe_and_is_idempotent(self):
        source = (
            '<p class="ballade-bidra"><a class="ballade-bidra-knapp" '
            'href="https://folkedans-redaksjon.vercel.app/bidra?oppskrift=%2Fold">'
            'Føreslå ei endring</a><span>Hjelp oss.</span></p>'
        )
        updated = feedback_link(source, '/ballade/ei_ballade/oppskrift2/')
        self.assertIn('Send bidrag eller tilbakemelding', updated)
        href = updated.split('Send bidrag eller tilbakemelding')[0].rsplit('href="', 1)[1]
        query = parse_qs(urlsplit(unescape(href.rstrip('">'))).query)
        self.assertEqual(query['oppskrift'], ['/ballade/ei_ballade/oppskrift2/'])
        self.assertNotIn('tilbakemelding', query)
        self.assertEqual(updated.count('ballade-bidra-knapp'), 1)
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
            self.assertNotIn("tilbakemelding=1", updated)

    def test_staging_warns_and_skips_missing_public_directories(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "root"
            destination = Path(temporary) / "pages"
            (root / "ballade").mkdir(parents=True)
            (root / "lydopptak/norsk-folkemusikksamling").mkdir(parents=True)
            (root / "balladearkiv").mkdir()
            original_root, original_public = lag_pages.ROOT, lag_pages.PUBLIC
            try:
                lag_pages.ROOT = root
                lag_pages.PUBLIC = {"ballade", "melodi"}
                output = StringIO()
                with redirect_stdout(output):
                    lag_pages.stage(destination)
            finally:
                lag_pages.ROOT, lag_pages.PUBLIC = original_root, original_public
            self.assertTrue((destination / "ballade").is_dir())
            self.assertFalse((destination / "melodi").exists())
            self.assertIn("manglande offentleg mappe: melodi", output.getvalue())


if __name__ == '__main__':
    unittest.main()
