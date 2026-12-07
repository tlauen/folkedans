"""Endringsloggen skal ha etterprøvbart grunnlag og berre gyldige offentlege lenkjer."""
import json
from pathlib import Path
import sys
import unittest
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'verktoy'))
from bygg_endringslogg import render

class LogTests(unittest.TestCase):
 def test_dates_sites_and_sources(self):
  entries=json.loads((ROOT/'innhald/endringslogg.json').read_text())['entries']
  self.assertEqual(len(entries),len({x['id'] for x in entries}))
  self.assertEqual(min(x['date'] for x in entries if x['site']=='folkedans'),'2026-03-05')
  self.assertEqual(min(x['date'] for x in entries if x['site']=='balladearkivet'),'2026-11-29')
  for entry in entries:
   if entry['reconstructed']:self.assertTrue(entry['sources'],entry['id'])
   if entry.get('link'):
    path=entry['link']['url'].split('#')[0];self.assertTrue((ROOT/path.lstrip('/')).exists(),path)
  doc=BeautifulSoup(render(entries),'html.parser')
  self.assertEqual(len(doc.select('[data-logg-site]')),2)
  for section in doc.select('[data-logg-site]'):
   dates=[x['datetime'] for x in section.select('time')];self.assertEqual(dates,sorted(dates,reverse=True))
   self.assertTrue(section.select('.logg-oppforing'))
 def test_markup_is_escaped(self):
  html=render([dict(id='synthetic',site='folkedans',date='2026-12-07',title='<script>',items=['<img>'],sources=[],reconstructed=False)])
  self.assertNotIn('<script>',html);self.assertIn('&lt;img&gt;',html)

if __name__=='__main__':unittest.main()
