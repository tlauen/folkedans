"""Namngitte tillegg til mangelfulle register, utan å endre originalarkivet."""
import json
from pathlib import Path
import re


def additions(root):
    items = json.loads((root / 'verktoy/ballade_tillegg.json').read_text())
    for item in items:
        files = sorted((root / 'ballade/arkiv/tekster_html' / item['code'][0]).glob(item['code'] + '_*.html'))
        item['texts'] = [file.relative_to(root / 'ballade/arkiv').as_posix() for file in files if not file.stem.endswith('_fnote')]
        if not item['texts']:
            raise ValueError('Manglar variantar: ' + item['code'])
        item['path'] = 'lister/tema_titler/variantar_' + item['code'] + '.html'
        if not (root / 'ballade/arkiv' / item['path']).is_file():
            raise ValueError('Manglar variantliste: ' + item['code'])
        item['tsb'] = 'tsb ' + item['code']
        item['variants'] = f'liste over variantane ({len(item["texts"])})'
    return items


def sort_key(value):
    return value.lower().replace('æ', '{a').replace('ø', '{b').replace('å', '{c')


def supplement_register(doc, path, items):
    """Før nye balladar inn i dei eksisterande hovud- og grupperegistra."""
    from bs4 import BeautifulSoup
    from html import escape
    letter = None
    if path == 'lister/alfatitler.html':
        selected, tsb_order = items, False
    elif path == 'lister/tsbtitler.html':
        selected, tsb_order = items, True
    elif re.fullmatch(r'lister/tsbalfa_titler/titler_[a-f]\.html', path):
        letter = Path(path).stem[-1]
        selected, tsb_order = [item for item in items if item['code'][0] == letter], False
    elif re.fullmatch(r'lister/tema_titler/[a-f]\d{3}_[a-f]\d{3}\.html', path):
        start, end = Path(path).stem.split('_')
        selected, tsb_order = [item for item in items if start <= item['code'] <= end], False
    else:
        return
    if not selected:
        return
    table = doc.find('table')
    if table is None:
        raise ValueError('Manglar registertabell: ' + path)
    for item in selected:
        title = escape(item['title'])
        link = f'<a href="/ballade/arkiv/{item["path"]}">{item["variants"]}</a>'
        values = [item['code'], link, title] if tsb_order else [title, link, item['code']]
        row = BeautifulSoup('<tr>' + ''.join('<td>' + value + '</td>' for value in values) + '</tr>', 'html.parser').tr
        key = item['code'] if tsb_order else sort_key(item['title'])
        placed = False
        for existing in table.find_all('tr'):
            cells = existing.find_all('td', recursive=False)
            if len(cells) < 3:
                continue
            code = cells[0 if tsb_order else 2].get_text(strip=True).lower()
            if not re.fullmatch(r'[a-f]\d{3}', code):
                continue
            current = code if tsb_order else sort_key(cells[0].get_text(strip=True))
            if current > key:
                existing.insert_before(row)
                placed = True
                break
        if not placed:
            table.append(row)
