"""Bygg eit statisk geografisk register med opphavlege stadtekstar."""
from collections import defaultdict
from html import escape
import json
from pathlib import Path

from bs4 import BeautifulSoup
from geografi import collect, sort_key, SPECIAL

ROOT = Path(__file__).resolve().parents[1]
BASE = '/ballade/geografi/'


def page(template, title, content, crumbs):
    doc = BeautifulSoup(template, 'html.parser')
    doc.title.string = title + ' – Balladearkivet – folkedans.net'
    doc.find(id='ballade-framside').decompose()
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


def main():
    template = (ROOT / 'ballade/index.html').read_text()
    records = collect(ROOT)
    regions = defaultdict(list)
    places = defaultdict(list)
    for row in records:
        regions[row['region']].append(row)
        places[row['geo_url']].append(row)
    output = {}
    overview = []
    ordered = sorted(regions, key=lambda name: (name in SPECIAL, sort_key(name)))
    intro = ('<p>Finn oppskrifter etter stadopplysningane i kjelda. Same ballade kan vere skriven opp fleire stader; '
             'dette viser ikkje nødvendigvis kvar balladen oppstod.</p>'
             '<p>Fylkesnamn og område følgjer arkivet, ikkje dagens kommunegrenser. '
             'Ukjende, usikre og samansette stadopplysningar står særskilt. '
             'Stader utan oppgitt område blir ikkje automatisk plasserte i eit fylke.</p>')
    entries = []
    for region in ordered:
        rows = regions[region]
        region_url = rows[0]['region_url']
        entries.append((region, region_url, len(rows)))
        local_urls = sorted({row['geo_url'] for row in rows}, key=lambda url: sort_key(places[url][0]['local']))
        locals_list = [(places[url][0]['local'], url, len(places[url])) for url in local_urls]
        description = '<p>' + amount(len(rows), 'oppskrift', 'oppskrifter') + ' · ' + amount(len(local_urls), 'stadoppføring', 'stadoppføringar') + '</p>'
        if region == 'Usikre eller samansette stadopplysningar':
            description += '<p>Kjelda oppgir ei usikker plassering eller fleire moglege stader. Desse er ikkje førte som sikre funn frå éin stad.</p>'
        elif region == 'Stader utan oppgitt fylke eller område':
            description += '<p>Desse stadtekstane manglar eit uttrykkjeleg fylke eller større område. Namna er bevarte utan å gjette på geografisk plassering.</p>'
        elif region == 'Ukjend stad':
            description += '<p>Kjelda manglar stad, eller seier at staden er ukjend. Den opphavlege ordlyden følgjer kvar oppskrift.</p>'
        description += linked_list(locals_list)
        output[region_url] = page(template, region, description, [('Geografisk register', BASE), (region, region_url)])
        overview.append({'name': region, 'url': region_url, 'count': len(rows), 'places': [dict(name=name, url=url, count=count) for name, url, count in locals_list]})
    main_entries = [entry for entry in entries if entry[0] not in SPECIAL]
    special_entries = [entry for entry in entries if entry[0] in SPECIAL]
    summary = f'<p>Registeret omfattar alle {len(records):,} oppskriftene.</p>'.replace(',', ' ')
    content = intro + summary + '<h2>Fylke og oppgitte område</h2>' + linked_list(main_entries)
    content += '<h2>Andre stadopplysningar</h2>' + linked_list(special_entries)
    output[BASE] = page(template, 'Geografisk register', content, [('Geografisk register', BASE)])
    for url, rows in places.items():
        first = rows[0]
        types = defaultdict(list)
        for row in rows:
            types[row['tsb']].append(row)
        content = ('<p><a href="' + first['region_url'] + '">' + escape(first['region']) + '</a> · ' + amount(len(rows), 'oppskrift', 'oppskrifter') + ' · ' + amount(len(types), 'balladetype', 'balladetypar') + '.</p>'
                   '<p>Stadtekstane frå kjelda er viste under kvar oppskrift. Stavemåtar og teiknsetjing kan vere samordna i overskrifta.</p>')
        for tsb, variants in sorted(types.items(), key=lambda item: (sort_key(item[1][0]['title']), item[0])):
            parent = variants[0]
            content += '<h2><a href="' + parent['parent_url'] + '">' + escape(parent['title']) + '</a> <small>TSB ' + tsb + '</small></h2><ul class="geografi-oppskrifter">'
            for row in sorted(variants, key=lambda row: int(row['variant'])):
                details = [('År', row['date']), ('Etter', row['singer']), ('Oppskrivar', row['collector'])]
                meta = ' · '.join(escape(key + ': ' + value) for key, value in details if value)
                content += '<li data-oppskrift="' + escape(row['source'], quote=True) + '"><a href="' + row['url'] + '">Variant ' + row['variant'] + '</a>'
                if meta:
                    content += '<p class="liste-meta">' + meta + '</p>'
                content += '<p class="liste-meta">Stad i kjelda: ' + escape(row['raw'] or 'ikkje oppgitt') + '</p></li>'
            content += '</ul>'
        output[url] = page(template, first['local'], content, [('Geografisk register', BASE), (first['region'], first['region_url']), (first['local'], url)])
    manifest_path = ROOT / 'ballade/genererte-sider.json'
    manifest = json.loads(manifest_path.read_text())
    registry_path = ROOT / 'ballade/geografi/oversyn.json'
    previous = json.loads(registry_path.read_text()) if registry_path.exists() else {}
    new_pages = {url.removeprefix('/ballade/').rstrip('/') for url in output}
    old_pages = set(previous.get('pages', []))
    retired = (set(manifest.get('retired', [])) | (old_pages - new_pages)) - new_pages
    for old in sorted(old_pages - new_pages):
        if not old.startswith('geografi/') or '..' in Path(old).parts:
            raise ValueError('Ugyldig geografisti: ' + old)
        (ROOT / 'ballade' / old / 'index.html').unlink(missing_ok=True)
    for url, html in output.items():
        target = ROOT / url.lstrip('/') / 'index.html'
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html)
    manifest['pages'] = sorted(set(manifest['pages']) | new_pages)
    manifest['retired'] = sorted(retired)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    registry_path.write_text(json.dumps({'total': len(records), 'regions': overview, 'pages': sorted(new_pages)}, ensure_ascii=False, indent=2) + '\n')
    print(f'Bygde {len(output)} geografisider for {len(records)} oppskrifter og {len(places)} stadoppføringar.')


if __name__ == '__main__':
    main()
