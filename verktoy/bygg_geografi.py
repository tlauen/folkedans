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
        from redaksjonelle_data import details_html
        content += details_html(ROOT,first,'place') + record_list(rows)
        output[url] = page(template, first['local'], content, [('Geografisk register', BASE), (first['region'], first['region_url']), (first['local'], url)])
    original_groups=defaultdict(list)
    for row in records:
        if row.get('_original_geo_url') and row['_original_geo_url']!=row['geo_url']:
            original_groups[(row['_original_geo_url'],row['_original_local'])].append(row)
    for (old_url,name),rows in original_groups.items():
        if old_url not in output:
            destinations={(row['local'],row['geo_url']) for row in rows}
            output[old_url]=page(template,name,'<p>Stadopplysningane er redigerte. Sjå dei oppdaterte oppføringane:</p>'+linked_list([(n,u,len([r for r in rows if r['geo_url']==u])) for n,u in sorted(destinations)]),[('Geografisk register',BASE),(name,old_url)])
    from redaksjonelle_data import aliases, active_items, item_details
    for item in active_items(ROOT,'place'):
        if item['public_path'] not in output:
            output[item['public_path']]=page(template,item['label'],item_details(ROOT,item)+'<p>Ingen oppskrifter er knytte til denne oppføringa enno.</p>',[('Geografisk register',BASE),(item['label'],item['public_path'])])
    for old_name,old_url,name,url in aliases(ROOT,'place'):
        if old_url not in output:
            output[old_url]=page(template,old_name,'<p>Denne stadoppføringa er samla under <a href="'+url+'">'+escape(name)+'</a>.</p>',[('Geografisk register',BASE),(old_name,old_url)])
    old_regions=defaultdict(list)
    for row in records:
        if row.get('_original_region_url') and row['_original_region_url']!=row['region_url']:
            old_regions[(row['_original_region_url'],row['_original_region'])].append(row)
    for (old_url,name),rows in old_regions.items():
        if old_url not in output:
            destinations={(row['region'],row['region_url']) for row in rows}
            output[old_url]=page(template,name,'<p>Områdeopplysningane er redigerte.</p>'+linked_list([(n,u,len([r for r in rows if r['region_url']==u])) for n,u in sorted(destinations)]),[('Geografisk register',BASE),(name,old_url)])
    publish(ROOT, output, 'ballade/geografi/oversyn.json' , {'total': len(records), 'regions': overview})
    print(f'Bygde {len(output)} geografisider for {len(records)} oppskrifter og {len(places)} stadoppføringar.')


if __name__ == '__main__':
    main()
