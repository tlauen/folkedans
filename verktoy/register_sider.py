"""Felles HTML-vising og utdatahandtering for arkivregister."""
from html import escape
import json
from pathlib import Path
from collections import defaultdict
from bs4 import BeautifulSoup
from geografi import sort_key

def page(template, title, content, crumbs):
    doc = BeautifulSoup(template, 'html.parser')
    doc.title.string = title + ' – Balladearkivet – folkedans.net'
    front = doc.find(id='ballade-framside')
    if front:
        front.decompose()
    reader = doc.find(id='ballade-lesar')
    reader.attrs.pop('hidden', None)
    reader.clear()
    reader['class'] = ['ballade-tekst', 'geografi-register']
    fragment = BeautifulSoup('<h1>' + escape(title) + '</h1>' + content, 'html.parser')
    reader.extend(list(fragment.contents))
    nav = doc.find(id='brodsmular')
    nav.clear()
    entries = [('Heim', '/'), ('Balladearkivet', '/ballade/')] + crumbs
    for index, (name, url) in enumerate(entries):
        li = doc.new_tag('li')
        if index == len(entries) - 1:
            li['aria-current'] = 'page'
            li.string = name
        else:
            link = doc.new_tag('a', href=url)
            link.string = name
            li.append(link)
        nav.append(li)
    # Dei merkte fellesdelane blir oppdaterte i det vanlege felles byggjesteget.
    return str(doc) + '\n'


def amount(number, singular, plural):
    return str(number) + " " + (singular if number == 1 else plural)


def linked_list(entries):
    return '<ul class="geografi-liste">' + ''.join(
        '<li><a href="' + url + '">' + escape(name) + '</a> <span class="muted">(' + amount(count, 'oppskrift', 'oppskrifter') + ')</span></li>'
        for name, url, count in entries) + '</ul>'



def record_list(rows):
    """Vis oppskrifter med rett balladetittel og dei originale metadatafelta."""
    groups = defaultdict(list)
    for row in rows:
        groups[(row['title'], row['tsb'], row['parent_url'])].append(row)
    result = ''
    for (title, tsb, url), variants in sorted(groups.items(), key=lambda item: (sort_key(item[0][0]), item[0][1])):
        result += '<h2><a href="' + url + '">' + escape(title) + '</a> <small>TSB ' + tsb + '</small></h2><ul class="geografi-oppskrifter">'
        for row in sorted(variants, key=lambda row: (int(row['variant']), row['source'])):
            fields = [('År', row['date']), ('Etter', row['singer']), ('Innsamlar', row['collector'])]
            meta = ' · '.join(escape(key + ': ' + value) for key, value in fields if value)
            result += '<li data-oppskrift="' + escape(row['source'], quote=True) + '"><a href="' + row['url'] + '">Oppskrift ' + row['variant'] + '</a>'
            if meta:
                result += '<p class="liste-meta">' + meta + '</p>'
            if row.get('reference'):
                result += '<p class="liste-meta">Kjeldetilvising: ' + escape(row['reference']) + '</p>'
            result += '<p class="liste-meta">Stad i kjelda: ' + escape(row['raw'] or 'ikkje oppgitt') + '</p></li>'
        result += '</ul>'
    return result


def publish(root, outputs, registry, data):
    manifest_path = root / 'ballade/genererte-sider.json'
    manifest = json.loads(manifest_path.read_text())
    registry_path = root / registry
    previous = json.loads(registry_path.read_text()) if registry_path.exists() else {}
    pages = {url.removeprefix('/ballade/').rstrip('/') for url in outputs}
    old_pages = set(previous.get('pages', []))
    prefixes = {url.removeprefix('/ballade/').split('/')[0] for url in outputs}
    retired = (set(manifest.get('retired', [])) | (old_pages - pages)) - pages
    for old in sorted(old_pages - pages):
        if not old or Path(old).is_absolute() or '..' in Path(old).parts or old.split('/')[0] not in prefixes:
            raise ValueError('Ugyldig registersti: ' + old)
        (root / 'ballade' / old / 'index.html').unlink(missing_ok=True)
    for url, html in outputs.items():
        target = root / url.lstrip('/') / 'index.html'
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html)
    manifest['pages'] = sorted((set(manifest['pages']) - old_pages) | pages)
    manifest['retired'] = sorted(retired)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    registry_path.write_text(json.dumps({**data, 'pages': sorted(pages)}, ensure_ascii=False, indent=2) + '\n')
