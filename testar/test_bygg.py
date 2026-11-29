import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]


def load_builder():
    spec = importlib.util.spec_from_file_location('bygg_lokalt', ROOT / 'balladearkiv/bygg_lokalt.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ArchiveBuildTests(unittest.TestCase):
    def fixture(self, folder):
        builder = load_builder()
        builder.ROOT = Path(folder) / 'balladearkiv'
        builder.SOURCE = builder.ROOT / 'balladearkivet'
        builder.DEST = Path(folder) / 'ballade/arkiv'
        builder.SOURCE.mkdir(parents=True)
        (builder.SOURCE / 'arkiv.html').write_text('<html><head><title>Arkiv</title></head><body>Ny kopi</body></html>')
        builder.DEST.mkdir(parents=True)
        (builder.DEST / 'arkiv.html').write_text('Eksisterande kopi')
        (builder.ROOT / 'nettstad-wayback').mkdir()
        return builder

    def test_fresh_checkout_with_tracked_marker_can_rebuild(self):
        self.assertNotIn('ballade/arkiv/.bygd-fra-lokalarkiv', (ROOT / '.gitignore').read_text().splitlines())
        self.assertTrue((ROOT / 'ballade/arkiv/.bygd-fra-lokalarkiv').is_file())
        with tempfile.TemporaryDirectory() as folder:
            builder = self.fixture(folder)
            (builder.DEST / '.bygd-fra-lokalarkiv').write_text('Generert')
            builder.main()
            self.assertIn('Ny kopi', (builder.DEST / 'arkiv.html').read_text())

    def test_unknown_existing_archive_is_preserved(self):
        with tempfile.TemporaryDirectory() as folder:
            builder = self.fixture(folder)
            with self.assertRaises(SystemExit):
                builder.main()
            self.assertEqual((builder.DEST / 'arkiv.html').read_text(), 'Eksisterande kopi')

    def test_failed_build_leaves_existing_archive_untouched(self):
        with tempfile.TemporaryDirectory() as folder:
            builder = self.fixture(folder)
            (builder.DEST / '.bygd-fra-lokalarkiv').write_text('Generert')
            with patch.object(builder, 'convert', side_effect=ValueError('Simulert feil')):
                with self.assertRaises(ValueError):
                    builder.main()
            self.assertEqual((builder.DEST / 'arkiv.html').read_text(), 'Eksisterande kopi')


class ConcurrentEditTests(unittest.TestCase):
    def test_edit_during_build_is_never_overwritten(self):
        spec = importlib.util.spec_from_file_location('bygg', ROOT / 'verktoy/bygg.py')
        builder = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(builder)
        with tempfile.TemporaryDirectory() as folder:
            builder.ROOT = Path(folder)
            (builder.ROOT / 'ballade').mkdir()
            page = builder.ROOT / 'ballade/index.html'
            original = '<h2>Last ned arkivet</h2><h2>Om materialet</h2>'
            edited = '<h2>Om materialet</h2><h2>Last ned arkivet</h2>'
            page.write_text(original)
            (builder.ROOT / 'ballade/genererte-sider.json').write_text('{"retired": []}')
            def edit_while_building(*args, **kwargs):
                page.write_text(edited)
            with patch.object(builder.subprocess, 'run', side_effect=edit_while_building), patch('sys.argv', ['bygg.py']):
                with self.assertRaisesRegex(SystemExit, 'Endringane dine er bevarte'):
                    builder.main()
            self.assertEqual(page.read_text(), edited)


if __name__ == '__main__':
    unittest.main()
