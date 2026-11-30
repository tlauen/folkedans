"""Delingsopplysningar for dei to framsidene, utan førebelse bilete."""
from html import escape
import re

FRAMSIDER = {
    'index.html': ('Folkedans', 'Ufullstendig oversyn over norske folkedansar', '/'),
    'ballade/index.html': ('Balladearkivet', 'Norske balladetekstar, oppskrifter og kjeldeopplysingar.', '/ballade/'),
}
ARKIVOMTALE = 'Norske balladar frå Balladearkivet 1997. Finn balladetekstar, oppskrifter og kjeldeopplysningar etter tittel, tema eller TSB-nummer.'
BLOCK = r'  <!-- delingsmetadata:start -->\n.*?  <!-- delingsmetadata:slutt -->\n'


def add_metadata(html, page):
    """Oppdater berre HEAD; bevar resten av sidemalen byte for byte."""
    if page not in FRAMSIDER:
        return html
    title, description, route = FRAMSIDER[page]
    head, body = html.split('</head>', 1)
    head = re.sub(BLOCK, '', head, flags=re.S)
    head = re.sub(r'^  <meta name="description"[^>]*>\n', '', head, flags=re.M)

    def meta(key, value, attribute='property'):
        return f'  <meta {attribute}="{key}" content="{escape(value, quote=True)}">\n'

    tags = '  <!-- delingsmetadata:start -->\n'
    tags += meta('description', description, 'name')
    for key, value in [('og:type', 'website'), ('og:site_name', 'folkedans.net'),
                       ('og:title', title), ('og:description', description),
                       ('og:url', 'https://folkedans.net' + route)]:
        tags += meta(key, value)
    tags += meta('twitter:card', 'summary', 'name')
    tags += meta('twitter:title', title, 'name')
    tags += meta('twitter:description', description, 'name')
    tags += '  <!-- delingsmetadata:slutt -->\n'
    return head + tags + '</head>' + body


def archive_template(html):
    """Framsida er òg sidemal: andre arkivsider skal ikkje arve delingskortet."""
    if not re.search(BLOCK, html, flags=re.S):
        return html
    html = re.sub(BLOCK, '', html, flags=re.S)
    return html.replace('  <title>Balladearkivet – folkedans.net</title>\n',
                        '  <title>Balladearkivet – folkedans.net</title>\n'
                        f'  <meta name="description" content="{ARKIVOMTALE}">\n')
