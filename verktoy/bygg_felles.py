"""Bygg songmetadata, songoversikt og felles navigasjon utan nettverkskall."""
import json
import re
from datetime import datetime, timezone
from html import escape
from pathlib import Path

from bs4 import BeautifulSoup
import yaml
from delingsmetadata import add_metadata, verify_images

ROOT = Path(__file__).resolve().parents[1]


def frontmatter(path):
    text = path.read_text(encoding='utf-8-sig').replace('\r\n', '\n').replace('\r', '\n')
    match = re.match(r'^---\n(.*?)\n---(?:\n|$)', text, re.S)
    if not match:
        raise ValueError(f'Manglar songmetadata: {path}')
    return yaml.safe_load(match[1]) or {}


def song_index():
    path = ROOT / 'innhald/innhald.json'
    data = json.loads(path.read_text())
    for song in data['songtekstar']:
        meta = frontmatter(ROOT / song['fil'] / 'tekst.md')
        song['kjelde'] = str(meta.get('kjelde', ''))
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    return data


def list_html(items, pdf=False):
    rows = []
    for item in items:
        href = '/' + item['fil'].lstrip('/')
        if not pdf:
            href = href.removesuffix('.html').rstrip('/') + '/'
        target = ' target="_blank" rel="noopener noreferrer"' if pdf else ''
        bits = []
        if item.get('tradisjonsomrade'):
            bits.append(escape(item['tradisjonsomrade']))
        if item.get('kjelde'):
            value = escape(item['kjelde'], quote=True)
            bits.append(f'Kjelde: <span data-kjelde-kode="{value}">{value}</span>')
        if item.get('merknad'):
            bits.append(escape(item['merknad']))
        meta = '<div class="liste-meta">' + ' · '.join(bits) + '</div>' if bits else ''
        rows.append('<li class="liste-rad"><a class="liste-lenkje" href="' + escape(href, quote=True) + '"' + target + '>' + escape(item['tittel']) + '</a>' + meta + '</li>')
    return '\n'.join(rows)


def replace_content(html, tag, identity, content):
    pattern = rf'(<{tag} id="{identity}"[^>]*>).*?(</{tag}>)'
    value, count = re.subn(pattern, lambda m: m[1] + content + m[2], html, flags=re.S)
    if count != 1:
        raise ValueError(f'Ventar eitt felt: {identity}, fann {count}')
    return value


def includes(html, page, top, footer):
    section = page.split('/')[0]
    active = {'song': 'innhald', 'pdf': 'innhald'}.get(section, section)
    if page == 'index.html':
        active = 'dans'
    main = re.search(r'<main\b[^>]*>', html)
    if not main:
        raise ValueError('Side med toppmeny manglar hovudinnhald: ' + page)
    tag = main[0]
    identity = re.search(r'\bid=["\']([^"\']+)', tag)
    target = identity[1] if identity else 'hovudinnhald'
    if not identity:
        tag = tag[:-1] + ' id="' + target + '">'
    if not re.search(r'\btabindex=', tag):
        tag = tag[:-1] + ' tabindex="-1">'
    html = html[:main.start()] + tag + html[main.end():]
    header = BeautifulSoup(top, 'html.parser')
    skip = header.select_one('.hopp-lenkje')
    if skip:
        skip['href'] = '/' + page.removesuffix('index.html') + '#' + target
    for link in header.select('nav a[data-nav]'):
        if link['data-nav'] == active:
            link['aria-current'] = 'page'
    for name, content in [('topp', str(header)), ('kolofon', footer)]:
        start = f'<!-- felles-{name}:start -->'
        end = f'<!-- felles-{name}:slutt -->'
        block = start + f'\n<div id="{name}-include">' + content + '</div>\n' + end
        pattern = re.escape(start) + '.*?' + re.escape(end)
        if start in html:
            html = re.sub(pattern, lambda m: block, html, count=1, flags=re.S)
        else:
            html = html.replace(f'<div id="{name}-include"></div>', block, 1)
    # Felles ressursar må oppdaterast også i nettlesarar med varm CDN-cache.
    for resource in ('stilar/hovud.css', 'skript/inkluder.js'):
        pattern = r'(["\'][^"\']*' + re.escape(resource) + r')(?:\?[^"\']*)?(["\'])'
        html = re.sub(pattern, lambda m: m[1] + '?v=20261130-uu1' + m[2], html)
    return html


def main():
    data = song_index()
    path = ROOT / 'innhald/index.html'
    html = path.read_text()
    for key, identity in [('songtekstar', 'song'), ('pdfar', 'pdf')]:
        html = replace_content(html, 'ul', identity + 'Liste', list_html(data[key], pdf=identity == 'pdf'))
        html = replace_content(html, 'div', identity + 'Status', f'{len(data[key])} oppføringar')
    path.write_text(html)
    path = ROOT / 'bilbokvadi/index.html'
    items = json.loads((ROOT / 'bilbokvadi/songar.json').read_text())
    rows = []
    for item in items:
        title = item['title']
        if item['ferdig']:
            title = str(frontmatter(ROOT / 'song' / item['slug'] / 'tekst.md').get('tittel', title))
            label = '<a class="liste-lenkje" href="' + escape(item['href'].rstrip('/') + '/', quote=True) + '">' + escape(title) + '</a>'
        else:
            label = '<span class="liste-lenkje" aria-disabled="true">' + escape(title) + '</span>'
        css = 'liste-rad' + ('' if item['ferdig'] else ' ikkje-ferdig')
        rows.append('<li class="' + css + '">' + label + '<div class="liste-meta">' + escape(item['description']) + '</div></li>')
    path.write_text(replace_content(path.read_text(), 'ol', 'bilbokvadi-liste', '\n'.join(rows)))
    top = (ROOT / 'delar/topp.html').read_text()
    footer = (ROOT / 'delar/kolofon.html').read_text().replace('<span id="årstal"></span>', '<span id="årstal">' + str(datetime.now(timezone.utc).year) + '</span>')
    verify_images(ROOT)
    count = 0
    for path in sorted(ROOT.rglob('*.html')):
        relative = path.relative_to(ROOT).as_posix()
        if relative.startswith(('balladearkiv/', 'ballade/arkiv/', 'node_modules/', 'delar/')):
            continue
        html = path.read_text()
        if 'id="topp-include"' not in html:
            continue
        html = includes(html, relative, top, footer)
        if relative in {'index.html', 'ballade/index.html'}:
            html = add_metadata(html, relative, ROOT)
        path.write_text(html)
        count += 1
    print(f'Bygde kjeldemetadata for {len(data["songtekstar"])} songar og felles navigasjon på {count} sider.')


if __name__ == '__main__':
    main()
