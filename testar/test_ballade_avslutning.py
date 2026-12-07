"""Ny kjeldevising må bevare all historisk tekst, også feilforma HTML."""
import collections
import re
import sys
import unittest
from pathlib import Path
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'verktoy'))
from ballade_avslutning import extract_notes,source_card

class EndingTests(unittest.TestCase):
    def test_all_historical_words_survive(self):
        checked=0
        for file in (ROOT/'ballade/arkiv/tekster_html').rglob('*_fnote.html'):
            doc=BeautifulSoup(file.read_text(),'html.parser')
            if not doc.find('a',attrs={'name':'sluttnote'}):continue
            before,notes,ref,fair=extract_notes(doc);checked+=1
            words=lambda s:collections.Counter(re.findall(r'\w+',s))
            old=words(doc.get_text(' ',strip=True))
            new=words(' '.join([before.get_text(' ',strip=True),BeautifulSoup(notes,'html.parser').get_text(' ',strip=True),ref,fair]))
            missing=old-new
            for word in ['Ekstra','opplysninger','Orig','orig','ms']:missing.pop(word,None)
            self.assertFalse(missing,(str(file),missing))
            self.assertEqual(len(before.select('tr')),len(doc.select('tr')),str(file))
        self.assertEqual(checked,3714)
    def test_fair_copy_and_safe_card(self):
        doc=BeautifulSoup((ROOT/'ballade/arkiv/tekster_html/a/a054_028_fnote.html').read_text(),'html.parser')
        before,notes,ref,fair=extract_notes(doc)
        self.assertEqual(fair,'Reinskrift NFS S. Bugge VIII, 90.')
        self.assertIn('Tillegg og retting',notes)
        self.assertEqual(len(before.select('tr')),35)
        card=source_card('<script>',[{'url':'https://samla.no/viewer/toc/a/','scope':'manuscript','provider':'SAMLA','note':'<img>'}],fair)
        self.assertNotIn('<script>',card);self.assertIn('&lt;img&gt;',card)
        self.assertIn('Opne manuskriptet i SAMLA',card)

if __name__=='__main__':unittest.main()
