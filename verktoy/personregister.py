"""Registeroppføringar baserte på uttrykkjelege metadata i arkivet."""
import hashlib
import re
from html import escape
from geografi import field, slug

ROLES = {'collector': ('oppskrivarar', 'Oppskrivarar og innsamlarar'),
         'reference': ('kjelder', 'Samlingar, bøker og kjeldetilvisingar'),
         'singer': ('songarar', 'Songarar og tradisjonsberarar')}


def label(value):
    # Berre ytre teiknsetjing og mellomrom. Initialar blir ikkje utvida til namn.
    return re.sub(r'\s+', ' ', value).strip(' ,.;') or 'Ikkje oppgitt'


# Dokumentert i originaloppskrift a004_002: SAMLAR «Sophus Bugge»,
# SIGNATUR «NFS S. Bugge I, s. 244 (Renskrift)». Berre eksakte former.
COLLECTOR_ALIASES = {'S. Bugge': 'Sophus Bugge', 'S.Bugge': 'Sophus Bugge'}
COLLECTOR_EVIDENCE = 'tekster_html/a/a004_002.html'


def collector_name(value):
    name = label(value)
    return COLLECTOR_ALIASES.get(name, name)


def collector_entry(value):
    return entry('collector', collector_name(value))


def source_group(value):
    if not value:
        return 'Ikkje oppgitt'
    # Samlingane blir grupperte etter den uttrykkjelege arkivforkortinga.
    match = re.match(r'^(NFS|TFM|UBO|BFS|EFI|BEFI|NIB|NRK|DFS|BFI|NoIB|NFL|BEI|EFA)\b', value, re.I)
    if match:
        prefix = match[1].upper()
        if prefix in {'NFS', 'TFM'}:
            for name, pattern in [('S. Bugge', r'(?:S\.?\s*|Sophus\s+)Bugge'), ('M. Moe', r'(?:M\.?\s*|Moltke\s+)Moe'), ('J. Moe', r'(?:J\.?\s*|Jørgen\s+)Moe'), ('M. B. Landstad', r'(?:M\.?\s*B\.?\s*)?Landstad'), ('R. Berge', r'(?:R\.?\s*|Rikard\s+)Berge'), ('J. Skar', r'(?:Johs?\.?\s*|Johannes\s+)Skar[d]?'), ('H. Ross', r'(?:H\.?\s*|Hans\s+)Ross')]:
                if re.search(pattern, value[len(match[0]):], re.I):
                    return prefix + ' – ' + name
        return prefix + ' – andre tilvisingar'
    for title in ['Gamle Norske Folkeviser', 'Norske Folkeviser', 'Norske Folkevisur', 'Norske Visefugg', 'Norsk visefugg', 'Vore Kjæmpeviser', 'Norske Fjeldmelodier', 'Gamalt or Sætesdal', 'Syn og Segn']:
        if title.casefold() in value.casefold():
            return title
    return 'Andre kjeldetilvisingar'


def entry(role, value):
    name = source_group(value) if role == 'reference' else label(value)
    # Hash gjer adressa stabil òg når nye namneformer kjem til.
    key = name.casefold()
    path = (slug(name)[:90] or 'oppforing') + '_' + hashlib.sha256(key.encode()).hexdigest()[:8]
    return name, '/ballade/' + ROLES[role][0] + '/' + path + '/'


def add_reference(root, row):
    path = root / 'ballade/arkiv' / row['source']
    full = path.with_name(path.stem + '_fnote.html')
    row['reference'] = field(full.read_text() if full.exists() else '', 'signatur')


def navigation(root, row):
    add_reference(root, row)
    return '<p class="ballade-personregister">Register: ' + ' · '.join(
        escape(ROLES[role][1].split(' og ')[0]) + ': <a href="' + resolved_entry(root,row,role)[1] + '">' + escape(resolved_entry(root,row,role)[0]) + '</a>'
        for role in ROLES) + '</p>'


def resolved_entry(root,row,role):
    from redaksjonelle_data import register_entry
    fallback=collector_entry(row[role]) if role=='collector' else entry(role,row[role])
    return register_entry(root,row,role,fallback)
