"""Avleidd søkjeindeks; originaltekst og kjeldebyte blir aldri endra."""
import json
from pathlib import Path
import re
from bs4 import BeautifulSoup
from geografi import collect
from personregister import add_reference, collector_name, resolved_entry
from redaksjonelle_data import search_terms

ROOT = Path(__file__).resolve().parents[1]


def date_period(raw):
    # Berre eintydige år og uttrykkjelege tiår. Usikre dateringar får eige val.
    text = raw.strip().strip('.')
    if re.fullmatch(r'\d{4}', text):
        return str(int(text) // 100 * 100)
    match = re.fullmatch(r'(\d{3})0[-–](?:åra|årene|aarene)', text, re.I)
    return str(int(match[1] + '0') // 100 * 100) if match else 'uavklart'


def text_content(source):
    doc = BeautifulSoup(source, 'html.parser')
    for tag in doc.select('head, script, style'):
        tag.decompose()
    # get_text med separator tek òg med fritekst i mangelfull historisk HTML.
    text = re.sub(r'\s+', ' ', doc.get_text(' ', strip=True)).strip()
    refrain = ' '.join(tag.get_text(' ', strip=True) for tag in doc.find_all(['refreng', 'refeng']))
    return text, refrain


def main():
    records = collect(ROOT)
    result = []
    for row in records:
        add_reference(ROOT, row)
        path = ROOT / 'ballade/arkiv' / row['source']
        source = path.with_name(path.stem + '_fnote.html').read_text()
        text, refrain = text_content(source)
        bin_match = re.search(r'BIN:\s*(\d+)', source)
        title_doc = BeautifulSoup(source, 'html.parser').find('h2')
        title = title_doc.get_text(' ', strip=True) if title_doc else ''
        result.append({**{key: row[key] for key in ['url', 'tsb', 'date', 'raw', 'region', 'collector', 'singer', 'reference', 'variant']},
                       'bin': bin_match[1], 'title': row['title'], 'sourceTitle': title,
                       'collectorGroup': resolved_entry(ROOT,row,'collector')[0],
                       'singerGroup': resolved_entry(ROOT,row,'singer')[0],
                       'referenceGroup': resolved_entry(ROOT,row,'reference')[0], 'period': date_period(row['date']),
                       'text': text + (' ' + search_terms(ROOT,row) if search_terms(ROOT,row) else ''), 'refrain': refrain})
    assert len(result) == 3714 and len({row['bin'] for row in result}) == len(result)
    (ROOT / 'ballade/sok-oppskrifter.json').write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'Bygde tekstsøk for {len(result)} oppskrifter, med kjeldeopplysningar og omkvede.')


if __name__ == '__main__':
    main()
