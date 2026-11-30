"""Bygg eit statisk geografisk register med opphavlege stadtekstar."""
from collections import defaultdict
from html import escape
import json
from pathlib import Path
from delingsmetadata import archive_template

from register_sider import page, amount, linked_list, record_list, publish
from geografi import collect, sort_key, SPECIAL

ROOT = Path(__file__).resolve().parents[1]
BASE = '/ballade/geografi/'



def main():
    template = archive_template((ROOT / 'ballade/index.html').read_text())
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
        content += record_list(rows)
        output[url] = page(template, first['local'], content, [('Geografisk register', BASE), (first['region'], first['region_url']), (first['local'], url)])
    publish(ROOT, output, 'ballade/geografi/oversyn.json', {'total': len(records), 'regions': overview})
    print(f'Bygde {len(output)} geografisider for {len(records)} oppskrifter og {len(places)} stadoppføringar.')


if __name__ == '__main__':
    main()
