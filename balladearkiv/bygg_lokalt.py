#!/usr/bin/env python3
"""Build an offline copy from the supplied archive without modifying its files."""
import html
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'balladearkivet'
DEST = ROOT.parent / 'ballade' / 'arkiv'
ATTR = re.compile(r'''(\b(?:href|src|background|action)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))''', re.I)
BASE = 'https://www.dokpro.uio.no/ballader/'

def decode(data):
    try: return data.decode('utf-8')
    except UnicodeDecodeError: return data.decode('windows-1252')

def target(value, source):
    value = html.unescape(value)
    if not value or value.startswith('#'): return None
    p = urlsplit(urljoin(BASE + source.as_posix(), value))
    if p.scheme not in ('http','https') or p.hostname not in ('dokpro.uio.no','www.dokpro.uio.no'): return None
    path = unquote(p.path)
    if path == '/ballader': path = '/ballader/arkiv.html'
    if path.startswith('/ballader/'): path = path[len('/ballader/'):]
    elif path.startswith('/bilder/'): path = path.lstrip('/')
    else: return None
    if path in ('lister/arkiv_gml.html', 'lister/arkiv.html'): path = 'arkiv.html'
    if path.endswith('/'): path += 'index.html'
    if '..' in Path(path).parts: raise ValueError(path)
    return Path(path), p.query, p.fragment

def convert(text, source):
    # Two supplied registers have an unfinished anchor before the logo.
    text = text.replace('<A HREF="<IMG SRC=', '<A HREF="../arkiv.html"><IMG SRC=')
    def replace(m):
        value = next(v for v in m.groups()[1:] if v is not None)
        resolved = target(value, source)
        if resolved is None: return m[0]
        path, query, fragment = resolved
        value = os.path.relpath(DEST / path, (DEST / source).parent)
        if query: value += '?' + query
        if fragment: value += '#' + fragment
        return m[1] + '"' + html.escape(value, quote=True) + '"'
    text = ATTR.sub(replace, text)
    text = re.sub(r'<meta\b[^>]*(?:charset|http-equiv\s*=\s*["\']?content-type)[^>]*>', '', text, flags=re.I)
    return re.sub(r'(<head\b[^>]*>)', r'\1<meta charset="utf-8">', text, count=1, flags=re.I)

class Links(HTMLParser):
    def __init__(self): super().__init__(); self.links=[]
    def handle_starttag(self, tag, attrs):
        for key,value in attrs:
            if key in ('href','src','background','action') and value: self.links.append(value)


def main():
    if not (SOURCE/'arkiv.html').is_file(): raise SystemExit('Finn ikkje arkiv.html i kjeldemappa')
    files = sorted(p for p in SOURCE.rglob('*') if p.is_file())
    if DEST.exists() and not (DEST/'.bygd-fra-lokalarkiv').exists():
        raise SystemExit('Ukjend eksisterande nettstad; avbryt for å bevare filene')
    # Bygg og kontroller før den eksisterande kopien blir erstatta.
    with tempfile.TemporaryDirectory(prefix='.arkiv-bygg-', dir=DEST.parent) as tmp:
        staging = Path(tmp)/'ny'
        staging.mkdir()
        build(files, staging)
        previous = Path(tmp)/'tidlegare'
        if DEST.exists():
            DEST.rename(previous)
        try:
            staging.rename(DEST)
        except BaseException:
            if previous.exists(): previous.rename(DEST)
            raise


def build(files, output):
    (output/'.bygd-fra-lokalarkiv').write_text('Generert av bygg_lokalt.py frå balladearkivet/')
    for p in files:
        rel=p.relative_to(SOURCE); out=output/rel;out.parent.mkdir(parents=True,exist_ok=True)
        if p.suffix.lower() in ('.html','.htm'): out.write_text(convert(decode(p.read_bytes()),rel),encoding='utf-8')
        else: shutil.copy2(p,out)
    (output/'index.html').write_text('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=arkiv.html"><a href="arkiv.html">Opne Balladearkivet</a>')
    missing=[]; external=set(); checked=0
    for p in files:
        if p.suffix.lower() not in ('.html','.htm'): continue
        rel=p.relative_to(SOURCE); parser=Links();parser.feed((output/rel).read_text())
        for value in parser.links:
            parts=urlsplit(value)
            if parts.scheme or parts.netloc:
                external.add(value);continue
            if not parts.path:continue
            checked+=1
            dest=((output/rel).parent/unquote(parts.path)).resolve()
            if not dest.is_relative_to(output.resolve()) or not dest.is_file():missing.append({'from':str(rel),'link':value})
    report={'source':'balladearkivet','source_files':len(files),'html_files':sum(p.suffix.lower() in ('.html','.htm') for p in files),'checked_local_links':checked,'missing_links':missing,'external_links':sorted(external)}
    (ROOT/'lokal-kontroll.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(f'{len(files)} kjeldefiler; {checked} lokale lenkjer kontrollerte; {len(missing)} lenkjer til manglande filer; {len(external)} ulike eksterne lenkjer.')

if __name__=='__main__':main()
