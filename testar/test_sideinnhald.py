"""The feedback picker and editorial catalogue must have identical field boundaries."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from bs4 import BeautifulSoup
spec=importlib.util.spec_from_file_location('sideinnhald',Path(__file__).resolve().parents[1]/'verktoy/sideinnhald.py')
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)

class ContentFields(unittest.TestCase):
    def test_whole_verses_and_source_scopes(self):
        html='<html><head></head><body><main><h1>Visa</h1><div data-source="nfs"><div class="verse-text"><p>Linje ein</p><p>Linje to</p></div></div><div data-source="nd"><p>Anna kjelde</p></div><div class="note-player"><p>Kontrollar</p></div></main></body></html>'
        first=BeautifulSoup(html,'html.parser');_,blocks=module.blocks(first,'/song/')
        self.assertEqual(len(blocks),3)
        self.assertIn('Linje to',blocks[1]['html'])
        self.assertIn('NFS',blocks[1]['label'])
        self.assertNotIn('Kontrollar',str(blocks))
        with tempfile.TemporaryDirectory() as folder:
            file=Path(folder)/'index.html';file.write_text(html)
            module.prepare(file,'/song/')
            packaged=BeautifulSoup(file.read_text(),'html.parser')
            self.assertEqual([n['data-content-id'] for n in packaged.select('[data-content-id]')],[b['id'] for b in blocks])
            self.assertEqual(len(packaged.select('[data-site-feedback]')),1)
            before=file.read_text();module.prepare(file,'/song/');self.assertEqual(file.read_text(),before)

    def test_source_change_does_not_reuse_a_field_identity(self):
        def identity(text):return module.blocks(BeautifulSoup('<main><p>'+text+'</p></main>','html.parser'),'/side/')[1][0]['id']
        self.assertNotEqual(identity('Før'),identity('Etter'))
        self.assertEqual(identity('Før'),identity('Før'))

if __name__=='__main__':unittest.main()
