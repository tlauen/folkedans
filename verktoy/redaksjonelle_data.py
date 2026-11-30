"""Legg godkjende registeropplysningar over arkivet utan å endre originalkjeldene.

Identitetane er dei same som i redaksjonspanelet. Koplingar ved samanslåing og
deling er uttrykkelege, ikkje gjetta frå namn. Utan publiserte data er bygginga
uendra. Alle HTML-felt blir rømde før vising.
"""
from functools import lru_cache
from html import escape
import json
from pathlib import Path

FIELDS = {
    'bygd': 'Bygd', 'dagensKommune': 'Dagens kommune', 'distrikt': 'Distrikt / dalføre',
    'historiskFylke': 'Historisk fylke', 'dagensFylke': 'Dagens fylke',
    'historiskOmrade': 'Historisk område', 'roller': 'Roller', 'levetid': 'Levetid',
    'arkiv': 'Arkiv', 'samling': 'Samling', 'bok': 'Bok / tittel', 'band': 'Band',
    'utgåve': 'Utgåve', 'identifikator': 'Identifikator / kjelde', 'merknad': 'Merknad',
}


@lru_cache(maxsize=8)
def load(root):
    root = Path(root)
    path = root / 'ballade/redaksjon/data.json'
    if not path.exists():
        return None
    data = json.loads(path.read_text())
    if data.get('schema_version') != 1:
        raise ValueError('Ukjend versjon av redaksjonsdata')
    data['entity_map'] = {e['id']: e for e in data['entities']}
    data['link_map'] = {(e['record_url'], e['role']): e['entity_id'] for e in data['links']}
    data['identity'] = json.loads((root / 'verktoy/register_identitet.json').read_text())['records']
    return data


def entity(root, row, role):
    data = load(root)
    if not data:
        return None
    role = 'source' if role == 'reference' else role
    key = (row['url'], role)
    ident = data['link_map'].get(key, data['identity'].get(row['url'], {}).get(role))
    visited = set()
    while ident in data['entity_map']:
        if ident in visited:
            raise ValueError('Sirkel i redaksjonell samanslåing')
        visited.add(ident)
        item = data['entity_map'][ident]
        if item['active']:
            return item
        ident = item.get('merged_into')
    return None


def safe_path(path):
    # Publiseringsdata kan aldri skrive sider utanfor Balladearkivet.
    if not isinstance(path, str) or not path.startswith('/ballade/') or not path.endswith('/') or any(part in ('..', '.') for part in path.split('/')) or '?' in path or '#' in path or '\\' in path or '//' in path:
        raise ValueError('Ugyldig redaksjonell nettadresse')
    return path


def register_entry(root, row, role, fallback):
    item = entity(root, row, role)
    if not item:
        return fallback
    path=safe_path(item['public_path'])
    if item['kind']=='person':
        path += {'collector':'oppskrivar/','singer':'songar/'}[role]
    return item['label'],path


def apply_geography(root, records):
    from geografi import slug
    for row in records:
        item = entity(root, row, 'place')
        if not item:
            continue
        details = item['details']
        row['_original_geo_url'] = row['geo_url']
        row['_original_local'] = row['local']
        row['_original_region'] = row['region']
        row['_original_region_url'] = row['region_url']
        row['local'] = item['label']
        row['region'] = (details.get('historiskFylke') or details.get('historiskOmrade')
                         or details.get('dagensFylke') or details.get('distrikt') or row['region'])
        row['region_url'] = '/ballade/geografi/' + (slug(row['region']) or 'ukjend') + '/'
        row['geo_url'] = safe_path(item['public_path'])


def details_html(root, row, role):
    item = entity(root, row, role)
    if not item:
        return ''
    return item_details(root,item)


def item_details(root,item):
    data=load(root)
    fields = ''.join('<div><dt>' + escape(FIELDS[k]) + '</dt><dd>' + escape(str(v)) + '</dd></div>'
                     for k in FIELDS if (v := item['details'].get(k)))
    forms = ('<h3>Namneformer i kjeldene</h3><ul class="redaksjonelle-namneformer" role="list">'
             + ''.join('<li>' + escape(name) + '</li>' for name in dict.fromkeys(item['aliases']))
             + '</ul>') if item['aliases'] else ''
    decisions = [p for p in data['decisions'] if item['id'] in p.get('entity_ids', [])]
    notes = ''
    for decision in decisions:
        notes += '<p>' + escape(decision['reason']) + '</p>'
        if decision['evidence']:
            notes += '<p>Dokumentasjon: ' + escape(decision['evidence']) + '</p>'
        if decision.get('credit'):
            notes += '<p>Bidrag: ' + escape(decision['credit']) + '.</p>'
    return ('<details class="redaksjonelle-opplysningar"><summary>Redaksjonelle opplysningar</summary>'
            + '<div class="redaksjonelt-innhald">'
            + ('<dl>' + fields + '</dl>' if fields else '') + forms
            + ('<div class="redaksjonell-grunngjeving"><h3>Bakgrunn for endringa</h3>' + notes + '</div>' if notes else '')
            + '</div></details>')


def search_terms(root, row):
    items = [entity(root, row, role) for role in ['collector', 'singer', 'reference', 'place']]
    return ' '.join(' '.join([e['label'], *e['aliases'], *e['details'].values()]) for e in items if e)


def aliases(root,kind,role=None):
    data=load(root)
    if not data:
        return []
    result=[]
    for item in data['entities']:
        if item['kind']!=kind or item['active'] or not item.get('merged_into'):
            continue
        target=item; visited=set()
        while not target['active'] and target.get('merged_into'):
            if target['id'] in visited:
                raise ValueError('Sirkel i redaksjonell samanslåing')
            visited.add(target['id']); target=data['entity_map'][target['merged_into']]
        old=safe_path(item['public_path']); new=safe_path(target['public_path'])
        if kind=='person':
            suffix={'collector':'oppskrivar/','singer':'songar/'}[role]; old+=suffix; new+=suffix
        result.append((item['label'],old,target['label'],new))
    return result


def active_items(root,kind):
    data=load(root)
    return [e for e in data['entities'] if e['kind']==kind and e['active']] if data else []
