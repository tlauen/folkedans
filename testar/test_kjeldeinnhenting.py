"""Registerbøker må ikkje forvekslast med Berge sine notatbøker."""
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'verktoy'))
from finn_kjeldekoplingar import berge_notebook_number, reference_key, roman

class SourceMatchingTests(unittest.TestCase):
    def test_overlapping_catalogue_numbers(self):
        notebook='Serie og underserie(r) F: Rikard Berges notatbøker Stykke/mappe L0002 Protokollnr./tidsrom nr. LXIV /1910'
        register='Serie og underserie(r) H: Kataloger/ registre Stykke/mappe L0064 Protokollnr./tidsrom nr. 64 /1912'
        self.assertEqual(roman(berge_notebook_number(notebook)),64)
        self.assertIsNone(berge_notebook_number(register))
        self.assertIsNone(berge_notebook_number('Protokollnr./tidsrom nr. LXIV /1910'))
        self.assertEqual(reference_key('TFM R. Berge LXIV, s. 86'),('berge','64'))
        self.assertNotEqual(reference_key('NFS S. Bugge a, s. 214'),reference_key('NFS S. Bugge I, s. 214'))

if __name__=='__main__':unittest.main()
