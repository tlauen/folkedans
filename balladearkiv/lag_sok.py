#!/usr/bin/env python3
"""Generate title/TSB index and variant navigation from the preserved archive.
Requires beautifulsoup4 (python3 -m pip install beautifulsoup4).
"""
import json
import sys
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin
ROOT=Path(__file__).resolve().parent.parent/'ballade'
ARCHIVE=ROOT/'arkiv'
sys.path.insert(0, str(ROOT.parent/'verktoy'))
from ballade_tillegg import additions
extra = additions(ROOT.parent)
records=[]
parents={}
soup=BeautifulSoup((ARCHIVE/'lister/alfatitler.html').read_text(), 'html.parser')
for row in soup.find_all('tr'):
    cells=row.find_all('td',recursive=False)
    if len(cells)<3: continue
    link=cells[1].find('a',href=True)
    if not link:continue
    path=urljoin('lister/alfatitler.html',link['href'])
    item={'title':cells[0].get_text(' ',strip=True),'path':path,'tsb':cells[2].get_text(' ',strip=True).strip('()'),'variants':cells[1].get_text(' ',strip=True)}
    records.append(item)
    for a in BeautifulSoup((ARCHIVE/path).read_text(), 'html.parser').find_all('a',href=True):
        variant=urljoin(path,a['href']).split('#')[0]
        if variant.startswith('tekster_html/'):
            parents.setdefault(variant,[]).append({'title':item['title'],'path':path})
            parents.setdefault(variant.replace('.html','_fnote.html'),[]).append({'title':item['title'],'path':path})
for item in extra:
    records.append({key: item[key] for key in ('title', 'path', 'tsb', 'variants')})
    for variant in item['texts']:
        parent = {'title': item['title'], 'path': item['path']}
        parents.setdefault(variant, []).append(parent)
        parents.setdefault(variant.replace('.html', '_fnote.html'), []).append(parent)
(ROOT/'sok.json').write_text(json.dumps({'titles':records,'parents':parents},ensure_ascii=False,separators=(',',':')))
print(f'{len(records)} titlar; navigasjon for {len(parents)} tekst- og fotnotesider.')
