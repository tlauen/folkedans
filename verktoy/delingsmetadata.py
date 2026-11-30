"""Sidevise delingsdata i ferdig HTML, lesbare utan JavaScript."""
from functools import lru_cache
from html import escape
import json
from pathlib import Path
import re
import struct
from urllib.parse import urlsplit

from bs4 import BeautifulSoup, Doctype
import yaml

ROOT = Path(__file__).resolve().parents[1]
IMAGES = {
    'folkedans': ('folkedans-v1.png', 'Folkedans. Dansar, songar og tradisjon. Burgunder skrift, lys bakgrunn og stiliserte dansarar. folkedans.net.'),
    'ballade': ('balladearkivet-v1.png', 'Balladearkivet. Tekstar, omkvede og kjelder. Burgunder skrift, lys bakgrunn og stiliserte dansarar. folkedans.net.'),
    'song': ('songar-v1.png', 'Songane. Songtekstar med vers og omkvede. Burgunder skrift, lys bakgrunn og stiliserte dansarar. folkedans.net.'),
}
PAGES = {
    '/': ('Folkedans', 'Ufullstendig oversyn over norske folkedansar'),
    '/innhald/': ('Songar og nedlastingar', 'Songtekstar, songdans og nedlastingar. Finn tekstar med vers, omkvede og kjeldeopplysningar på folkedans.net.'),
    '/bilbokvadi/': ('Bilbokvædi', 'Oversyn over songane i Bilbokvædi, med lenkjer til dei ferdige songtekstane.'),
    '/kjelder/': ('Kjelder til folkedansen', 'Bøker, samlingar og andre kjelder til norske folkedansar og songar. Finn forklaringar til kjeldetilvisingane på folkedans.net.'),
    '/om/': ('Om folkedans.net', 'Bakgrunnen for folkedans.net og Balladearkivet. Les om kjeldene, arbeidet med nettstaden og korleis du kan bidra.'),
    '/ballade/alfabetisk/': ('Balladane frå A til Å', 'Alfabetisk register over balladetitlane i Balladearkivet. Finn ei vise og les oppskriftene med merknader og kjeldeopplysningar.'),
    '/ballade/tsb/': ('Balladane etter TSB-nummer', 'Utforsk balladetypar og oppskrifter etter TSB-nummer i det historiske Balladearkivet.'),
    '/ballade/tema/': ('Balladar etter tema', 'Utforsk tema og motiv i den norske balladetradisjonen, med lenkjer til oppskrifter i Balladearkivet.'),
    '/ballade/oppskrivarar/': ('Oppskrivarar og innsamlarar', 'Finn balladeoppskrifter etter oppskrivar eller innsamlar. Namneformene og kjeldeopplysningane følgjer arkivet.'),
    '/ballade/songarar/': ('Songarar og tradisjonsberarar', 'Finn balladeoppskrifter etter songarar og tradisjonsberarar som er oppgitte i arkivet.'),
    '/ballade/kjelder/': ('Kjeldene til balladane', 'Samlingar, bøker og kjeldetilvisingar i Balladearkivet, med lenkjer til oppskriftene.'),
    '/ballade/geografi/': ('Kvar vart balladane skrivne opp?', 'Utforsk stadopplysningane i Balladearkivet. Finn oppskrifter etter fylke, område og stad slik dei er oppgitte i kjeldene.'),
}


def clean(value, limit=None):
    text = re.sub(r'\s+', ' ', str(value or '')).strip()
    if limit and len(text) > limit:
        text = text[:limit - 1].rsplit(' ', 1)[0] + '…'
    return text


def page_path(page):
    if Path(page).is_absolute() or '..' in Path(page).parts:
        raise ValueError('Ugyldig sidesti: ' + page)
    return '/' + page.removesuffix('index.html')


@lru_cache(maxsize=4)
def context(root):
    domain = (root / 'CNAME').read_text().strip()
    if not re.fullmatch(r'[A-Za-z0-9.-]+', domain):
        raise ValueError('CNAME må vere eit domenenamn utan protokoll eller sti')
    def load(path, default):
        file = root / path
        return json.loads(file.read_text()) if file.exists() else default
    rows = load('ballade/sok-oppskrifter.json', [])
    types = load('ballade/sok-titlar.json', [])
    songs = {}
    for file in sorted((root / 'song').glob('*/tekst.md')):
        match = re.match(r'^---\s*\n(.*?)\n---(?:\n|$)', file.read_text(encoding='utf-8-sig').replace('\r\n', '\n'), re.S)
        if match:
            songs['/song/' + file.parent.name + '/'] = yaml.safe_load(match[1]) or {}
    return {'origin': 'https://' + domain,
            'rows': {row['url']: row for row in rows},
            'types': {item['url']: item for item in types},
            'songs': songs, 'total': len(rows)}


def metadata_for(page, document_title, root=ROOT):
    data = context(root)
    path = page_path(page)
    category = 'ballade' if path.startswith('/ballade/') else 'song' if path.startswith(('/song/', '/innhald/', '/bilbokvadi/')) else 'folkedans'
    title = clean(document_title)
    title = re.sub(r'\s*[–—-]\s*folkedans\.net$', '', title, flags=re.I)
    if category == 'ballade':
        title = re.sub(r'\s*[–—-]\s*Balladearkivet$', '', title)
    description = 'Dansar, songar og kjelder til norsk folkedans på folkedans.net.'
    if path in data['rows']:
        row = data['rows'][path]
        title = f'{row["title"]} – oppskrift {row["variant"]}'
        details = ' · '.join(clean(row[key]) for key in ('date', 'singer', 'raw') if row.get(key))
        description = f'TSB {row["tsb"]} · BIN {row["bin"]}. '
        if details:
            description += details + '. '
        description += 'Les balladeteksten med merknader og kjeldeopplysningar.'
    elif path == '/ballade/':
        title = 'Balladearkivet'
        description = 'Norske balladetekstar, oppskrifter og kjeldeopplysingar.'
    elif path in data['types']:
        item = data['types'][path]
        title = item['title']
        description = f'Oppskriftslista for «{title}» ({clean(item["tsb"]).upper()}). Utforsk balladetekstar og kjeldeopplysningar i Balladearkivet.'
    elif path in data['songs']:
        song = data['songs'][path]
        title = clean(song.get('tittel')) or title
        description = 'Songtekst med vers og kjeldeopplysningar.'
        if song.get('kjelde'):
            description += ' Kjelde: ' + clean(song['kjelde']) + '.'
    elif path in PAGES:
        title, description = PAGES[path]
    elif path.startswith('/ballade/oppskrivarar/'):
        description = f'Balladeoppskrifter knytte til {title}, med opphavlege namneformer og kjeldeopplysningar.'
    elif path.startswith('/ballade/songarar/'):
        description = f'Oppskrifter med {title} som oppføring i songarregisteret. Les tekstane og dei historiske kjeldeopplysningane.'
    elif path.startswith('/ballade/geografi/'):
        description = f'{title}: stadopplysningar og oppskrifter i Balladearkivet. Finn balladetekstar og les dei opphavlege kjeldetilvisingane.'
    elif path.startswith('/ballade/kjelder/'):
        description = f'{title}: kjeldetilvisingar og tilhøyrande balladeoppskrifter. Les tekstane med merknader og full signatur.'
    elif category == 'ballade':
        description = f'{title}. Utforsk oppskrifter, register og historiske kjeldeopplysningar i Balladearkivet.'
    elif category == 'song':
        description = f'{title}. Songside på folkedans.net.'
    filename, alt = IMAGES[category]
    return {'title': clean(title) or 'Folkedans', 'description': clean(description, 240),
            'url': data['origin'] + path, 'image': data['origin'] + '/bilete/deling/' + filename,
            'image_alt': alt, 'category': category}


def add_metadata(html, page, root=ROOT):
    match = re.search(r'(<head\b[^>]*>)(.*?)(</head>)', html, re.I | re.S)
    # Dei korte gamle .html-vidaresendingane har implisitt HEAD. Gjer han
    # uttrykkjeleg, slik at også delingsrobotar finn metadataa.
    if not match:
        source = BeautifulSoup(html, 'html.parser')
        skeleton = BeautifulSoup('<!doctype html><html lang="nn"><head></head><body></body></html>', 'html.parser')
        for node in list(source.contents):
            if isinstance(node, Doctype):
                continue
            if getattr(node, 'name', None) in {'meta', 'link', 'title', 'script', 'noscript'}:
                skeleton.head.append(node)
            else:
                skeleton.body.append(node)
        return add_metadata(str(skeleton), page, root)
    head = BeautifulSoup(match[2], 'html.parser')
    title = head.title.get_text(' ', strip=True) if head.title else ''
    data = metadata_for(page, title, root)
    for tag in list(head.find_all('meta')):
        name = tag.get('name', '').lower()
        prop = tag.get('property', '').lower()
        if name == 'description' or name.startswith('twitter:') or prop.startswith('og:'):
            tag.decompose()
    for tag in head.select('link[rel="canonical"]'):
        tag.decompose()
    # Alle verdiar blir HTML-escapa; kjeldetittel og namn er aldri rå HTML.
    def meta(key, value, attr='property'):
        return '<meta ' + attr + '="' + key + '" content="' + escape(str(value), quote=True) + '">'
    tags = ['<link rel="canonical" href="' + escape(data['url'], quote=True) + '">',
            meta('description', data['description'], 'name')]
    tags += [meta(key, value) for key, value in [
        ('og:type', 'website'), ('og:site_name', 'folkedans.net'), ('og:locale', 'nn_NO'),
        ('og:title', data['title']), ('og:description', data['description']), ('og:url', data['url']),
        ('og:image', data['image']), ('og:image:secure_url', data['image']), ('og:image:type', 'image/png'),
        ('og:image:width', 1200), ('og:image:height', 630), ('og:image:alt', data['image_alt'])]]
    tags += [meta(key, value, 'name') for key, value in [
        ('twitter:card', 'summary_large_image'), ('twitter:title', data['title']),
        ('twitter:description', data['description']), ('twitter:image', data['image']), ('twitter:image:alt', data['image_alt'])]]
    # Fjern tomrom etter gamle metadata, også når HEAD kjem frå sidemalen.
    content = '\n'.join(str(node).strip() for node in head.contents if str(node).strip()) + '\n' + '\n'.join(tags) + '\n'
    return html[:match.start(2)] + '\n' + content + html[match.end(2):]


def verify_images(root=ROOT):
    for filename, _ in IMAGES.values():
        file = root / 'bilete/deling' / filename
        data = file.read_bytes()
        if data[:8] != b'\x89PNG\r\n\x1a\n' or struct.unpack('>II', data[16:24]) != (1200, 630) or len(data) >= 8_000_000:
            raise ValueError('Ugyldig delingsbilete: ' + str(file))
