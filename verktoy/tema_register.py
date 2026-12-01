"""Vis det historiske temahierarkiet som eit lesbart register.

Kjelda har uavslutta LI-element og to tomme mellomnivå under gruppe D.
UL-nivåa gir hierarkiet; tomme lenkjer blir hoppa over utan å miste barna.
"""
from html import escape
from pathlib import PurePosixPath
import re


def topics(document, routes):
    groups = []
    stack = []
    for link in document.select('ul a[href]'):
        name = link.get_text(' ', strip=True)
        filename = PurePosixPath(link['href']).name
        match = re.fullmatch(r'([a-f])(\d{3})_([a-f])(\d{3})\.html', filename)
        if not name or not match:
            continue
        source = 'lister/tema_titler/' + filename
        level = len(link.find_parents('ul'))
        node = {
            'name': name,
            'letter': match[1].upper(),
            'range': f'{match[1].upper()}{match[2]}–{match[3].upper()}{match[4]}',
            'url': '/ballade/' + routes[source] + '/',
            'children': [],
        }
        while stack and stack[-1][0] >= level:
            stack.pop()
        if stack:
            stack[-1][1]['children'].append(node)
        else:
            groups.append(node)
        stack.append((level, node))
    if [group['letter'] for group in groups] != list('ABCDEF'):
        raise ValueError('Temaregisteret må ha dei seks hovudgruppene A–F.')
    return groups


def topic_list(nodes, heading_level=3):
    result = '<ul class="tema-liste">'
    for node in nodes:
        title, url, code = (escape(node[key], quote=True) for key in ('name', 'url', 'range'))
        interval = '<span class="tema-tsb"><span class="berre-skjermlesar">TSB </span>' + code + '</span>'
        if node['children']:
            result += (f'<li class="tema-undergruppe"><h{heading_level}>'
                       f'<a href="{url}"><span>{title} <span aria-hidden="true">→</span></span>{interval}</a>'
                       f'</h{heading_level}>' + topic_list(node['children'], heading_level + 1) + '</li>')
        else:
            result += (f'<li class="tema-rad"><a href="{url}"><span>{title}</span>{interval}'
                       '<span class="tema-lenkjepil" aria-hidden="true">→</span></a></li>')
    return result + '</ul>'


def render_topics(document, routes, homepage=False):
    groups = topics(document, routes)
    if homepage:
        title = '<h2>Utforsk tema og hovudgrupper</h2>'
        intro = 'Opne ei gruppe for å sjå undertema, eller gå til alle balladane i gruppa.'
    else:
        title = '<h1>Tematisk oversyn over balladane</h1>'
        intro = 'Utforsk dei seks hovudgruppene i den nordiske balladekatalogen. Opne ei gruppe for å sjå undertema.'
    base = '/ballade/' if homepage else '/ballade/tema/'
    group_heading = 3 if homepage else 2
    result = ('<div class="tema-register">' + title + '<p>' + intro + '</p>'
              '<div class="tema-verktoy"><nav class="tema-snarvegar" aria-label="Hopp til balladegruppe">')
    for group in groups:
        letter = group['letter']
        result += f'<a href="{base}#tema-{letter.lower()}" aria-label="Gruppe {letter}: {escape(group["name"], quote=True)}">{letter}</a>'
    result += '</nav>'
    if homepage:
        result += '<a class="tema-heile" href="/ballade/tema/">Heile temaoversynet <span aria-hidden="true">→</span></a>'
    result += ('<button class="tema-opne-alle" type="button" hidden>Opne alle grupper</button></div>'
               '<div class="tema-grupper">')
    for group in groups:
        letter, title, url = (escape(group[key], quote=True) for key in ('letter', 'name', 'url'))
        label = f'<span class="tema-bokstav">{letter}</span><span class="tema-gruppenamn">{title}</span>'
        if group['children']:
            opened = ' open' if letter == 'A' and not homepage else ''
            summary_label = f'<span class="tema-bokstav">{letter}</span><h{group_heading} class="tema-gruppenamn">{title}</h{group_heading}>'
            result += (f'<details class="tema-gruppe" id="tema-{letter.lower()}"{opened}>'
                       f'<summary>{summary_label}<span class="tema-gruppepil" aria-hidden="true"></span></summary>'
                       f'<div class="tema-innhald"><p class="tema-alle"><a href="{url}">Sjå alle i gruppa '
                       '<span aria-hidden="true">→</span></a></p>' + topic_list(group['children'], group_heading + 1) + '</div></details>')
        else:
            result += (f'<h{group_heading} class="tema-direkte" id="tema-{letter.lower()}"><a href="{url}">{label}'
                       f'<span class="tema-direktepil" aria-hidden="true">→</span></a></h{group_heading}>')
    return result + '</div></div>'
