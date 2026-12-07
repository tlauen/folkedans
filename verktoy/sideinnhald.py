"""Shared content boundaries for the feedback picker and editorial content catalogue.

Historical source files are never rewritten. Pages packaging marks only readable
blocks, so the public picker and the editor always refer to the same element.
"""
import gzip
import hashlib
import json
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SELECT = 'h1, h2, h3, p, dt, dd, samlar, kjelde, stad, signatur, dato, .verse-text, .ballade-oppsett tr > td:last-child, .all-verses > article > .verse-number'


def blocks(soup, path):
    main = soup.select_one('main')
    if not main:
        return []
    title = main.select_one('h1, h2')
    title = title.get_text(' ', strip=True) if title else path
    result = []
    accepted = set()
    reserved_headings = 0
    for node in main.select(SELECT):
        # Keep the old heading slots so changing verse typography does not
        # invalidate existing corrections and feedback for the verse text.
        if node.name == 'strong' and 'verse-number' in node.get('class', []):
            reserved_headings += 1
            continue
        if any(id(parent) in accepted for parent in node.parents):
            continue
        if node.select_one('p, h1, h2, h3, td, .verse-text') and 'verse-text' not in node.get('class', []):
            continue
        if node.find_parent(['nav', 'header', 'footer']):
            continue
        if any('note-player' in parent.get('class', []) or 'ballade-bidra' in parent.get('class', []) or 'film-feature' in parent.get('class', []) for parent in [node, *node.parents] if parent.name):
            continue
        text = node.get_text(' ', strip=True)
        if not text or len(text)>30000:
            continue
        # Outer tags and attributes stay under site control. Only the block's contents are edited.
        html = node.decode_contents().strip()
        source_hash = hashlib.sha256(html.encode()).hexdigest()
        scope = next((p.get('data-source') for p in [node,*node.parents] if p.name and p.get('data-source')), '')
        position = len(result) + reserved_headings
        key = hashlib.sha256(f'{path}\n{scope}\n{position}\n{source_hash}'.encode()).hexdigest()[:32]
        label = ('Vers' if node.name=='td' or 'verse-text' in node.get('class',[]) else 'Ordforklaring' if node.name in ('dt','dd') else 'Tittel' if node.name.startswith('h') else 'Tekst')
        result.append({'id':key,'source_hash':source_hash,'label':label + (f' · {scope.upper()}' if scope else '')+' · '+text[:85], 'html':html,'format':'html'})
        accepted.add(id(node))
        node['data-content-id'] = key
    return title, result


def pages(root=ROOT):
    for file in sorted(root.glob('*.html')):
        yield file, '/'+file.name.removesuffix('index.html')
    for folder in ('folkedanspedia','song','melodi','ballade','innhald','om','kjelder'):
        for path in sorted((root/folder).rglob('*.html')):
            rel=path.relative_to(root).as_posix()
            if '/arkiv/' in rel or '/notar/' in rel:
                continue
            yield path, '/'+rel.removesuffix('index.html')


def build(root=ROOT):
    catalog={}
    for file,path in pages(root):
        parsed=blocks(BeautifulSoup(file.read_text(),'html.parser'),path)
        if parsed:
            title,items=parsed
            markdown=file.with_name('tekst.md')
            if path.startswith('/song/') and markdown.exists():
                raw=markdown.read_text();h=hashlib.sha256(raw.encode()).hexdigest()
                items.append({'id':'lyrics-'+hashlib.sha256(path.encode()).hexdigest()[:24],'source_hash':h,'label':'Songtekst, bakgrunn og kjelder','html':raw,'format':'lyrics'})
            catalog[path]={'title':title,'site':'balladearkivet' if path.startswith('/ballade/') else 'folkedans','blocks':items}
    for file in sorted((root/'melodi').glob('*/heile-songen/vers.json')):
        data=json.loads(file.read_text()); slug=data['id']
        html=json.dumps(data,ensure_ascii=False,separators=(',',':'))
        source_hash=hashlib.sha256(html.encode()).hexdigest()
        item={'id':'scansion-'+slug,'source_hash':source_hash,'label':'Skandering · heile songen','html':html,'format':'scansion'}
        for path in [f'/melodi/{slug}/',f'/melodi/{slug}/heile-songen/',f'/folkedanspedia/{slug}/syng-med/']:
            if path in catalog:catalog[path]['blocks'].append(item)
    output=root/'redaksjon/data/sideinnhald.json.gz';output.parent.mkdir(parents=True,exist_ok=True)
    raw=json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode()
    compressed=bytearray(gzip.compress(raw,mtime=0));compressed[9]=255
    output.write_bytes(compressed)
    print(f'Redigerbart sideinnhald: {len(catalog)} sider, {sum(len(p["blocks"]) for p in catalog.values())} felt.')


def prepare(file,path):
    """Mark packaged pages and add the same feedback entry point everywhere."""
    html=file.read_text()
    if 'data-site-feedback' in html:
        return
    soup=BeautifulSoup(html,'html.parser')
    parsed=blocks(soup,path)
    if not parsed or not soup.body or not soup.head:
        return
    for old in soup.select('.ballade-bidra'):
        old.decompose()
    main=soup.select_one('main[data-songtekst]')
    if main:
        main['data-lyrics-id']='lyrics-'+hashlib.sha256(path.encode()).hexdigest()[:24]
    from urllib.parse import urlencode
    a=soup.new_tag('a',href='https://folkedans-redaksjon.vercel.app/tilbakemelding?'+urlencode({'side':path}),attrs={'class':'site-feedback-launch','data-site-feedback':''})
    a.string='Gi tilbakemelding';soup.body.append(a)
    css=soup.new_tag('link',rel='stylesheet',href='/stilar/tilbakemelding.css?v=20261206-1');soup.head.append(css)
    script=soup.new_tag('script',src='/skript/tilbakemelding.js?v=20261206-1',defer='');soup.body.append(script)
    if soup.select_one('[data-note-song]') and not soup.select_one('script[src*="melodi-side.js"]'):
        melody=soup.new_tag('script',src='/skript/melodi-side.js?v=20261207-versnummer',defer='');soup.body.append(melody)
    file.write_text(str(soup))

if __name__=='__main__':build()
