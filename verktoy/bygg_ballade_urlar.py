"""Bygg ferdige HTML-sider og URL-kart (krev beautifulsoup4)."""
import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlencode
from html import escape

from bs4 import BeautifulSoup, Doctype
from ballade_tillegg import additions, supplement_register
from geografi import collect, navigation
from personregister import navigation as person_navigation
from arkiv_tilgjenge import prepare, report
from delingsmetadata import archive_template
from tema_register import render_topics
from ballade_register_alias import register_aliases

root = Path(__file__).resolve().parents[1] / 'ballade'
data = json.loads((root / 'sok.json').read_text())
previous_routes = json.loads((root / 'urlar.json').read_text()) if (root / 'urlar.json').exists() else {}
extra = additions(root.parent)
extra_by_path = {item['path']: item for item in extra}
extra_by_text = {path: item for item in extra for text in item['texts'] for path in (text, text.replace('.html', '_fnote.html'))}
routes = {}
def slug(text):
    text = text.lower().replace('æ', 'ae').replace('ø', 'o')
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '_', text).strip('_')

routes['lister/alfatitler.html'] = 'alfabetisk'
routes['lister/tsbtitler.html'] = 'tsb'
routes['lister/tema_titler/tsb_tema.html'] = 'tema'
for letter, name in zip('abcdef', ['naturmytiske', 'legendeviser', 'historiske', 'riddarballadar', 'kjempe_og_trollballadar', 'skjemteballadar']):
    routes[f'lister/tsbalfa_titler/titler_{letter}.html'] = f'gruppe/{name}'
used = set(routes.values())
for item in data['titles']:
    name = slug(item['title'])
    if name in used:
        name += '_' + slug(item['tsb'])
    assert name not in used, name
    used.add(name)
    routes[item['path']] = name
    source = (root / 'arkiv' / item['path']).read_text()
    for target, number in re.findall(r'href=["\']([^"\']+)["\'][^>]*>\s*variant\s+(\d+)', source, re.I):
        path = urljoin(item['path'], target)
        routes.setdefault(path, f'{name}/oppskrift{number}')
# Give supplementary registers and information pages stable paths too.
for file in sorted((root / 'arkiv').rglob('*.html')):
    path = file.relative_to(root / 'arkiv').as_posix()
    if path.endswith('_fnote.html'):
        continue
    if path.startswith('tekster_html/') and path not in routes:
        source = file.read_text()
        heading = re.search(r'<h2[^>]*>(.*?)</h2>', source, re.I | re.S)
        title = re.sub(r'<[^>]+>', '', heading[1]) if heading else file.stem
        routes[path] = slug(title) + '_' + file.stem.split('_')[0] + '/oppskrift' + str(int(file.stem.split('_')[-1]))
    routes.setdefault(path, 'register/' + path.removesuffix('.html'))
register_targets = register_aliases(root / 'arkiv', data['titles'])
for path, target in register_targets.items():
    routes[path] = routes[target]
for path, url in list(routes.items()):
    notes = path.replace('.html', '_fnote.html')
    if (root / 'arkiv' / notes).exists():
        routes[notes] = url
assert routes['tekster_html/a/a047_008.html'] == 'agnete_og_havmannen/oppskrift1'
(root / 'sok-titlar.json').write_text(json.dumps([
    {**{key: item[key] for key in ('title', 'tsb', 'variants')}, 'url': '/ballade/' + routes[item['path']] + '/'}
    for item in data['titles']
], ensure_ascii=False, separators=(',', ':')) + '\n')
(root / 'urlar.json').write_text(json.dumps(routes, ensure_ascii=False, indent=2) + '\n')
geo_by_source = {row['source']: row for row in collect(root.parent, routes, data['parents'])}
# Framsida deler temahierarkiet med den eigne temasida.
front_path = root / 'index.html'
front_source = BeautifulSoup((root / 'arkiv/lister/tema_titler/tsb_tema.html').read_text(), 'html.parser')
front = front_path.read_text()
front = re.sub(r'(<!-- framside-tema:start -->).*?(<!-- framside-tema:slutt -->)',
               lambda m: m[1] + '\n' + render_topics(front_source, routes, homepage=True) + '\n        ' + m[2], front, flags=re.S)
front_path.write_text(front)
template = front

for path, url in routes.items():
    template = template.replace('/ballade/?side=' + path, '/ballade/' + url + '/')
(root / 'index.html').write_text(template)
template = archive_template(template)
accessibility = []

def render(path):
    """Flytt arkivinnhaldet inn i sidemalen ved bygging, utan nettlesarskript."""
    notes = path.replace('.html', '_fnote.html')
    display_path = notes if notes in routes else path
    source_url = '/ballade/arkiv/' + display_path
    doc = BeautifulSoup((root / 'arkiv' / display_path).read_text(), 'html.parser')
    supplement_register(doc, path, extra)
    for tag in doc.select('script,style,link,meta,base,iframe,object,embed,form'):
        tag.decompose()
    # Fontformatering høyrer til i CSS; behald all tekst og nestla innhald.
    for font in doc.find_all('font'):
        font.unwrap()
    if path.startswith('lister/'):
        # Oppskrift er visingsnamnet for ei nedskriving; råregisteret er urørt.
        forms = {'variant': 'oppskrift', 'variantar': 'oppskrifter', 'varianter': 'oppskrifter', 'variantane': 'oppskriftene', 'variantene': 'oppskriftene'}
        for text in list(doc.find_all(string=True)):
            def term(match):
                word = match[0]
                replacement = forms[word.lower()]
                return replacement.capitalize() if word[0].isupper() else replacement
            updated = re.sub(r'(?i)\bvariant(?:ane|ene|ar|er)?(?=\b|\d)', term, str(text))
            if updated != str(text):
                text.replace_with(updated)
        # Feilplasserte komma utanfor tabellceller blir flytta framfor tabellen
        # av nettlesaren. Fjern berre slike lause komma i registra.
        for text in list(doc.find_all(string=True)):
            if text.parent.name in {'table', 'thead', 'tbody', 'tfoot', 'tr'} and text.strip() == ',':
                text.extract()
    for img in doc.find_all('img'):
        if re.search(r'dp_vign|bull_rust', img.get('src', ''), re.I):
            parent = img.parent
            img.decompose()
            if parent.name == 'a' and not parent.get_text(strip=True) and not parent.contents:
                parent.decompose()
    for tag in doc.find_all(True):
        for attr in list(tag.attrs):
            if attr.startswith('on') or attr in {'style', 'bgcolor', 'color', 'face', 'size', 'width', 'height', 'align', 'valign', 'cellspacing', 'cellpadding', 'border'}:
                del tag[attr]
        for attr in ('href', 'src', 'background'):
            if attr not in tag.attrs:
                continue
            url = urljoin(source_url, tag[attr])
            parts = urlsplit(url)
            if parts.scheme and parts.scheme not in {'http', 'https', 'mailto'}:
                del tag[attr]
                continue
            if attr == 'href' and not parts.netloc and parts.path.startswith('/ballade/arkiv/') and parts.path.endswith('.html'):
                target = parts.path.removeprefix('/ballade/arkiv/')
                if target in {path, display_path}:
                    url = '/ballade/' + routes[path] + '/#' + (parts.fragment or 'ballade-lesar')
                elif target in routes:
                    url = '/ballade/' + routes[target] + '/'
                    if parts.fragment:
                        url += '#' + parts.fragment
            # Manglande historiske støttefiler skal ikkje bli klikkbare 404-lenkjer.
            if attr == 'href' and not parts.netloc and not parts.scheme:
                local = root.parent / parts.path.lstrip('/')
                if not local.exists():
                    tag.name = 'span'
                    del tag[attr]
                    tag['title'] = 'Denne lenkja er ikkje tilgjengeleg i arkivkopien.'
                    tag.append(' (ikkje tilgjengeleg i arkivkopien)')
                    continue
            tag[attr] = url
    heading = doc.find(['h2', 'h1'])
    if heading:
        # Uavslutta H2 i 79 temalister omsluttar sjølve tabellen. Bevar
        # tabellane før overskrifta blir forma; ikkje la clear() fjerne dei.
        for table in list(heading.find_all('table')):
            heading.insert_after(table.extract())
    title = (extra_by_path.get(path) or extra_by_text.get(path) or {}).get('title') or (heading.get_text(strip=True) if heading else doc.title.get_text(strip=True) if doc.title else 'Balladearkivet')
    if heading is None and path in extra_by_path:
        heading = doc.new_tag('h1')
        (doc.body or doc).insert(0, heading)
    if heading:
        heading.name = 'h1'
        heading.clear()
        heading.string = title
    assessment = prepare(doc, path, title)
    accessibility.append(assessment)
    for table in list(doc.find_all('table')):
        wrapper = doc.new_tag('div', attrs={'class': 'ballade-rulle'})
        if 'ballade-datatabell' in table.get('class', []):
            wrapper['tabindex'] = '0'
            wrapper['role'] = 'region'
            wrapper['aria-label'] = 'Tabell: ' + (title or 'balladeregister')
        table.wrap(wrapper)
    body = doc.body or doc
    if body is doc and doc.head:
        doc.head.decompose()
    content = ''.join(str(child) for child in body.contents if not isinstance(child, Doctype))
    if path == 'lister/tema_titler/tsb_tema.html':
        # Les hierarkiet frå urørt kjelde: lenkjene i doc er alt omskrivne.
        source_doc = BeautifulSoup((root / 'arkiv' / path).read_text(), 'html.parser')
        content = render_topics(source_doc, routes)
    if path in geo_by_source:
        row = geo_by_source[path]
        bin_match = re.search(r'BIN:\s*(\d+)', (root / 'arkiv' / path).read_text())
        content = ('<div class="ballade-oppskrift" data-bin="' + bin_match[1] + '" data-tsb="' + row['tsb'] + '" lang="' + escape(assessment['language'], quote=True) + '">' + content + '</div>')
        content += '<p class="ballade-referanse">Balladearkivet 1997 · BIN ' + bin_match[1] + ' · TSB ' + row['tsb'] + '</p>'
        contribute_url = 'https://folkedans-redaksjon.vercel.app/bidra?' + urlencode({'oppskrift': row['url']})
        feedback_url = 'https://folkedans-redaksjon.vercel.app/bidra?' + urlencode({'oppskrift': row['url'], 'tilbakemelding': '1'})
        content += ('<section class="ballade-bidra" aria-labelledby="bidrag-oppskrift-tittel">'
                    '<div><h2 id="bidrag-oppskrift-tittel">Hjelp oss med opplysingar</h2>'
                    '<p>Personar, kjelder og stader. Meld òg frå om feil på balladetittel eller TSB-nummer.</p></div>'
                    '<a class="ballade-bidra-knapp" href="' + escape(contribute_url, quote=True)
                    + '">Føreslå ei endring</a>'
                    '<a class="ballade-bidra-knapp" href="' + escape(feedback_url, quote=True)
                    + '">Meld feil på tittel eller TSB</a></section>')
        content += navigation(geo_by_source[path])
        content += person_navigation(root.parent, geo_by_source[path])
    if path not in geo_by_source:
        content = '<div class="ballade-kjelde" lang="' + escape(assessment['language'], quote=True) + '">' + content + '</div>'
    content += ('<p class="ballade-verktoy"><a href="/ballade/">Til balladearkivet</a>'
                '<a href="' + escape(source_url, quote=True) + '">Vis denne sida i historisk utgåve</a></p>')
    own = next((item for item in data['titles'] if item['path'] == path), None)
    if own:
        audio_tsb = own['tsb'].upper().replace('TSB ', '')
        audio_ballad = '/ballade/' + routes[path] + '/'
        content += '<section class="ballade-lydopptak" data-lyd-tsb="' + escape(audio_tsb, quote=True) + '" data-lyd-ballade="' + escape(audio_ballad, quote=True) + '" hidden></section>'
    parents = data.get('parents', {}).get(path, [])
    crumbs = '<li><a href="/">Heim</a></li><li><a href="/ballade/">Balladearkivet</a></li>'
    if parents:
        parent = parents[0]
        crumbs += '<li><a href="/ballade/' + routes[parent['path']] + '/">' + escape(parent['title']) + '</a></li>'
    crumbs += '<li aria-current="page">' + escape(own['title'] if own else title) + '</li>'
    page = template.replace('<title>Balladearkivet – folkedans.net</title>', '<title>' + escape(title) + ' – Balladearkivet – folkedans.net</title>')
    page = re.sub(r'(<ol id="brodsmular">).*?(</ol>)', lambda m: m[1] + crumbs + m[2], page, flags=re.S)
    page = page.replace('<div id="ballade-lesar" class="ballade-tekst" hidden></div>', '<div id="ballade-lesar" class="ballade-tekst">' + content + '</div>')
    if path == 'lister/tema_titler/tsb_tema.html':
        page = re.sub(r'/ballade/ballade\.css\?[^"\s]+', '/ballade/ballade.css?v=20261201-tema', page)
        page = page.replace('</body>', '<script src="/ballade/tema.js?v=20261201" defer></script>\n</body>')
    if path.startswith('lister/'):
        page = page.replace('id="ballade-lesar" class="ballade-tekst"', 'id="ballade-lesar" class="ballade-tekst ballade-register"')
    return '\n'.join(line.rstrip() for line in page.split('\n'))


for path, url in routes.items():
    if path.endswith('_fnote.html'):
        continue
    content = render(path)
    if path in register_targets:
        # Ta med originalkjelda i tilgjengegjennomgangen, utan å skrive
        # kopien over den kanoniske balladesida.
        continue
    destination = root / url / 'index.html'
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(content)
(root / 'tilgjenge-oversyn.json').write_text(json.dumps(report(accessibility), ensure_ascii=False, indent=2) + '\n')
print(f'Bygde {len(set(routes.values()))} ferdige HTML-sider.')

# Behald gamle genererte adresser som statiske vidaresendingar.
current_urls = set(routes.values())
retired = set()
manifest = root / 'genererte-sider.json'
previous_manifest = json.loads(manifest.read_text()) if manifest.exists() else {}
retired.update(previous_manifest.get('retired', []))
# Desse namnlause adressene skal fjernast, etter eigaren sitt uttrykkjelege ønske.
retired.update(old for source, old in previous_routes.items() if (source in extra_by_text or source in extra_by_path) and old not in current_urls and old.startswith('_'))
aliases = {old: routes[source] for source, old in previous_routes.items() if source in routes and old not in current_urls and old not in retired}
for old, target in previous_manifest.get('aliases', {}).items():
    if target in retired or old in retired:
        retired.add(old)
    else:
        aliases[old] = target
for old in sorted(retired):
    file = root / old / 'index.html'
    if not old or Path(old).is_absolute() or file.is_relative_to(root / 'arkiv') or '..' in Path(old).parts:
        raise ValueError('Ugyldig utdatasti: ' + old)
    file.unlink(missing_ok=True)
    directory = file.parent
    while directory != root and directory.exists() and not any(directory.iterdir()):
        directory.rmdir()
        directory = directory.parent
# Følg eventuelle tidlegare vidaresendingar heilt fram til gjeldande adresse.
for old in aliases:
    target = aliases[old]
    seen = {old}
    while target in aliases and target not in seen:
        seen.add(target)
        target = aliases[target]
    if target not in current_urls:
        raise ValueError(f'Ugyldig vidaresending: {old} -> {target}')
    aliases[old] = target
for file in root.rglob('index.html'):
    if file.is_relative_to(root / 'arkiv') or file == root / 'index.html':
        continue
    relative = file.parent.relative_to(root).as_posix()
    if relative in current_urls:
        continue
    old = re.search(r'data-arkivside="([^"]+)"', file.read_text())
    if old and old[1] in routes:
        aliases[relative] = routes[old[1]]
for old, target in aliases.items():
    if old in current_urls:
        continue
    href = '/ballade/' + target + '/'
    file = root / old / 'index.html'
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text('<!doctype html>\n<html lang="nn"><head><meta charset="utf-8">'
                    '<script>location.replace(' + json.dumps(href) + ' + location.search + location.hash)</script>'
                    '<noscript><meta http-equiv="refresh" content="0;url=' + escape(href, quote=True) + '"></noscript>'
                    '<link rel="canonical" href="' + href + '"><title>Sida har flytta</title>'
                    '</head><body><p><a href="' + href + '">Opne balladeteksten</a></p></body></html>\n')
manifest.write_text(json.dumps({'pages': sorted(set(routes.values())), 'aliases': aliases, 'retired': sorted(retired)}, ensure_ascii=False, indent=2) + '\n')
print(f'Bevarte {len(aliases)} gamle adresser som vidaresendingar.')
