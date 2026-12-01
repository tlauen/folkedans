"""Delingstekstar og valde bilete for heile nettstaden."""
from html import escape
import re

NETTSTADOMTALE = 'Ufullstendig oversyn over norske folkedansar.'
ARKIVOMTALE = 'Norske balladetekstar, oppskrifter og kjeldeopplysingar.'

FRAMSIDER = {
    'index.html': ('Folkedans', NETTSTADOMTALE, '/'),
    'ballade/index.html': ('Balladearkivet', ARKIVOMTALE, '/ballade/'),
}
BLOCK = r'  <!-- delingsmetadata:start -->\n.*?  <!-- delingsmetadata:slutt -->\n'


def add_metadata(html, page):
    """Oppdater berre HEAD; bevar resten av sidemalen byte for byte."""
    if '</head>' not in html:
        return html
    if page not in FRAMSIDER:
        if page.startswith(('balladearkiv/', 'ballade/arkiv/')):
            return html
        head, body = html.split('</head>', 1)
        # Erstatt òg eldre metadata med ulik innrykk, attributtrekkjefølgje og sitatteikn.
        head = re.sub(r"[ \t]*<meta\b(?=[^>]*\b(?:name|property)\s*=\s*[\"'](?:description|og:description|twitter:description)[\"'])[^>]*>[ \t]*\n?", '', head, flags=re.I)
        description = ARKIVOMTALE if page.startswith('ballade/') or page == 'ballade.html' else NETTSTADOMTALE
        for attribute, key in [('name', 'description'), ('property', 'og:description'), ('name', 'twitter:description')]:
            head += f'  <meta {attribute}="{key}" content="{description}">\n'
        return head + '</head>' + body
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
    html = re.sub(IMAGE_BLOCK, '', html, flags=re.S)
    html = re.sub(r'      <!-- framside-innleiing:start -->.*?<!-- framside-innleiing:slutt -->\n', '', html, flags=re.S)
    html = re.sub(r'      <!-- framside-innhald:start -->.*?<!-- framside-innhald:slutt -->\n', '', html, flags=re.S)
    html = re.sub(r'  <script src="/ballade/tema\.js[^"]*" defer></script>\n', '', html)
    if not re.search(BLOCK, html, flags=re.S):
        return html
    html = re.sub(BLOCK, '', html, flags=re.S)
    return html.replace('  <title>Balladearkivet – folkedans.net</title>\n',
                        '  <title>Balladearkivet – folkedans.net</title>\n'
                        f'  <meta name="description" content="{ARKIVOMTALE}">\n')


IMAGE_BLOCK = r'  <!-- delingsbilete:start -->\n.*?  <!-- delingsbilete:slutt -->\n'


def add_share_image(html, page):
    """Vel arkivbiletet under /ballade/ og nettstadbiletet elles."""
    if '</head>' not in html:
        return html
    head, body = html.split('</head>', 1)
    head = re.sub(IMAGE_BLOCK, '', head, flags=re.S)
    head = re.sub(r'^[ \t]*<meta name="twitter:card"[^>]*>\n', '', head, flags=re.M)
    archive = page.startswith('ballade/') or page == 'ballade.html'
    filename = 'lenkebilete-ballade.png' if archive else 'lenkebilete-folkedans-net.png'
    image_url = 'https://folkedans.net/ballade/bilete/' + filename
    alt = ('Balladearkivet på folkedans.net' if archive else 'Folkedans.net') + ' – historisk illustrasjon av dansarar.'
    tags = '  <!-- delingsbilete:start -->\n'
    for key, value in [('og:image', image_url), ('og:image:secure_url', image_url),
                       ('og:image:type', 'image/png'), ('og:image:width', '1200'),
                       ('og:image:height', '630'), ('og:image:alt', alt)]:
        tags += f'  <meta property="{key}" content="{escape(value, quote=True)}">\n'
    for key, value in [('twitter:card', 'summary_large_image'), ('twitter:image', image_url), ('twitter:image:alt', alt)]:
        tags += f'  <meta name="{key}" content="{escape(value, quote=True)}">\n'
    tags += '  <!-- delingsbilete:slutt -->\n'
    return head + tags + '</head>' + body
