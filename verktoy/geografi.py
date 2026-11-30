"""Geografiske kjeldeopplysningar. Tolkar stadtekst, ikkje dagens kommunegrenser."""
from collections import defaultdict
import hashlib
from html import escape, unescape
import json
from pathlib import Path
import re
import unicodedata

# Berre uttrykkjelege område i kjelda. Ingen automatisk gissing ut frå stadnamn.
COUNTIES = [
    ('Telemark', r'telemark|thelemarken|tel\.?'),
    ('Aust-Agder', r'aust\s*-?\s*agder|a\.?\s*-\s*agder'),
    ('Vest-Agder', r'vest\s*-?\s*agder|v\.?\s*-\s*agder'),
    ('Akershus', r'akershus|a-hus'), ('Buskerud', r'buskerud'),
    ('Hedmark', r'hedmark|hedemark'), ('Oppland', r'oppland|opland'),
    ('Østfold', r'østfold'), ('Vestfold', r'vestfold'),
    ('Rogaland', r'rogaland'), ('Hordaland', r'hordaland|hordeland'),
    ('Sogn og Fjordane', r'sogn og (?:fjordane|fjordene|fjorande)'),
    ('Møre og Romsdal', r'møre og romsdal'),
    ('Nord-Trøndelag', r'nord\s*-?\s*trøndelag'),
    ('Sør-Trøndelag', r'sør\s*-?\s*trøndelag|s\.\s*trondhjem'),
    ('Nordland', r'nordland'), ('Troms', r'troms'), ('Finnmark', r'finnmark'),
    ('Oslo', r'oslo'),
]
AREAS = [
    ('Setesdal', r'setesdal|sætesdal|sætersdalen'), ('Valdres', r'valdres'),
    ('Solør', r'solør'), ('Gudbrandsdalen', r'gudbrandsdalen'),
    ('Hallingdal', r'hallingdal(?:en)?'), ('Hardanger', r'hardanger'),
    ('Nordhordland', r'nordhord(?:a)?land'), ('Sunnhordland', r'sunnhordland'),
    ('Sunnfjord', r'sunnfjord|søndfjord'), ('Østerdalen', r'østerdalen'),
    ('Dalane', r'dalanne?'), ('Jæren', r'jæren'), ('Vestlandet', r'vestlandet'),
    ('Agder', r'agder|agd\.?'), ('USA', r'u\.?\s*s\.?\s*a\.?'),
    ('Kristiania', r'kristiania|christiania|chra\.?'),
]
SPECIAL = {'Ukjend stad', 'Usikre eller samansette stadopplysningar', 'Stader utan oppgitt fylke eller område'}
UNKNOWN = re.compile(r'^(?:(?:uten|urten) lokal(?:itet|isering|iet)|ukjent(?: lokalitet)?|ikkje lokalisert|ikke nærere lokalisert)[. ]*$', re.I)


def normalise(value):
    text = unicodedata.normalize('NFC', value).replace('Ö', 'Ø').replace('ö', 'ø')
    text = re.sub(r'\s+', ' ', text).strip().strip('"').strip(' .,')
    text = re.sub(r'\s*-\s*', '-', text)
    text = re.sub(r'\bSkafsaa\b', 'Skafså', text, flags=re.I)
    text = re.sub(r'\b(?:Sætesdal|Sætersdalen)\b', 'Setesdal', text, flags=re.I)
    return text


def slug(value):
    value = value.casefold().replace('æ', 'ae').replace('ø', 'o')
    value = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '_', value).strip('_')


def sort_key(value):
    return value.casefold().replace('æ', '{a').replace('ø', '{b').replace('å', '{c')


def matches(text, definitions):
    result = []
    for name, pattern in definitions:
        found = list(re.finditer(r'(?<!\w)(?:' + pattern + r')(?!\w)', text, re.I))
        if found:
            result.append((name, found))
    return result


def classify(raw):
    text = normalise(raw)
    if not text or UNKNOWN.fullmatch(text):
        return 'Ukjend stad', 'Stad ikkje oppgitt'
    found = matches(text, COUNTIES)
    masked = text
    for _, occurrences in found:
        for match in reversed(occurrences):
            masked = masked[:match.start()] + ' ' * (match.end() - match.start()) + masked[match.end():]
    if len(found) > 1 or re.search(r'\?|\b(?:eller|trolig|truleg|trulegvis|og)\b|\bel\.(?:\s|$)|/', masked, re.I):
        return 'Usikre eller samansette stadopplysningar', text
    if not found:
        found = matches(text, AREAS)
    if len(found) > 1:
        return 'Usikre eller samansette stadopplysningar', text
    if not found:
        return 'Stader utan oppgitt fylke eller område', text
    region, occurrences = found[0]
    # Eit spørsmålsteikn i sjølve områdenamnet skal òg reknast som usikkert.
    if '?' in text:
        return 'Usikre eller samansette stadopplysningar', text
    local = text
    for match in reversed(occurrences):
        local = local[:match.start()] + local[match.end():]
    local = re.sub(r'\bi\s*$', '', local, flags=re.I).strip(' .,')
    if not local or UNKNOWN.fullmatch(local):
        local = 'Utan nærare stad'
    elif local.casefold() in {'nedre', 'øvre'}:
        local += ' ' + region
    return region, normalise(local)


def field(source, tag):
    match = re.search(r'<' + tag + r'\b[^>]*>(.*?)</' + tag + '>', source, re.I | re.S)
    return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]*>', '', match[1]))).strip() if match else ''


def collect(root, routes=None, parents=None, editorial=True):
    archive = root / 'ballade/arkiv'
    if routes is None:
        routes = json.loads((root / 'ballade/urlar.json').read_text())
    if parents is None:
        parents = json.loads((root / 'ballade/sok.json').read_text())['parents']
    records = []
    places = defaultdict(list)
    for path in sorted((archive / 'tekster_html').rglob('*.html')):
        if path.stem.endswith('_fnote'):
            continue
        source = path.relative_to(archive).as_posix()
        text = path.read_text()
        raw = field(text, 'stad')
        region, local = classify(raw)
        parent = parents[source][0]
        row = {'source': source, 'raw': raw, 'region': region, 'local': local,
               'title': parent['title'], 'parent_url': '/ballade/' + routes[parent['path']] + '/',
               'url': '/ballade/' + routes[source] + '/', 'tsb': path.stem.split('_')[0].upper(),
               'variant': routes[source].rsplit('/oppskrift', 1)[-1],
               'date': field(text, 'dato'), 'singer': field(text, 'kjelde'), 'collector': field(text, 'samlar')}
        records.append(row)
        places[(region, local.casefold())].append(row)
    bases = defaultdict(list)
    for key in places:
        bases[(slug(key[0]), slug(key[1]) or 'stad')].append(key)
    for (area_slug, place_slug), keys in bases.items():
        for key in keys:
            suffix = '_' + hashlib.sha256(key[1].encode()).hexdigest()[:8] if len(keys) > 1 else ''
            url = f'/ballade/geografi/{area_slug}/{place_slug}{suffix}/'
            display = min((row['local'] for row in places[key]), key=lambda name: (not name[:1].isupper(), name))
            for row in places[key]:
                row.update(local=display, geo_url=url, region_url=f'/ballade/geografi/{area_slug}/')
    from redaksjonelle_data import apply_geography
    if editorial:
        apply_geography(root, records)
    return records


def navigation(row):
    return ('<p class="ballade-geografi">Geografisk register: <a href="' + row['region_url'] + '">' + escape(row['region']) +
            '</a> / <a href="' + row['geo_url'] + '">' + escape(row['local']) + '</a></p>')
