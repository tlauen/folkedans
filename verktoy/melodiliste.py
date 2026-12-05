"""Felles melodiliste for begge byggjestega, med kjelde og bokrekkjefølgje."""
from html import escape


def melody_listing(catalog):
    groups = [g for g in catalog if not g.get('aggregate')]
    def book_key(group):
        code = group.get('source_code', '')
        return (0 if code == 'NF:S' else 1 if code == 'NF:T' else 2, code)
    def page_key(group):
        try:
            return int(group.get('table_page', ''))
        except (ValueError, TypeError):
            return float('inf')
    groups.sort(key=lambda g: (book_key(g), page_key(g), g['title']))
    books = {}
    rows = []
    for group in groups:
        code = group.get('source_code', '')
        label = {'NF:S': 'Songdansboka', 'NF:T': 'Turdansboka'}.get(code, group.get('source_title') or code or 'Uoppgjeven kjelde')
        books[code] = label
        page = group.get('table_page', '')
        metadata = label + (f' · side {page}' if page != '' else '')
        scansion = ''
        if group.get('karaoke_url'):
            scansion = f'<a class="melodi-scansion" href="/{escape(group["karaoke_url"], quote=True)}" aria-label="{escape(group["title"], quote=True)}: spel med skandering">Med skandering <span aria-hidden="true">→</span></a>'
        rows.append(f'<li data-book="{escape(code, quote=True)}"><a href="/melodi/{escape(group["id"], quote=True)}/"><span class="melodi-title">{escape(group["title"])}</span><span class="melodi-source">{escape(metadata)}</span><span aria-hidden="true">→</span></a>{scansion}</li>')
    options = ''.join(f'<option value="{escape(code, quote=True)}">{escape(label)}</option>' for code, label in books.items())
    return '''<link rel="stylesheet" href="/stilar/melodiliste.css?v=1">
<script src="/skript/melodiliste.js?v=1" defer></script>
<p><a href="/">Til danselistene</a></p>
<h1>Melodiar og slåttar</h1>
<p>Lytt til melodiane og følg notane. Lista følgjer sidetala i bøkene, med Songdansboka først.</p>
<div class="melodi-controls" hidden>
<label>Sorter etter<select id="melodi-sort"><option value="book">Rekkjefølgje i boka</option><option value="title">Alfabetisk (A–Å)</option></select></label>
<label>Bok<select id="melodi-book"><option value="">Alle bøker</option>''' + options + '''</select></label>
</div>
<p id="melodi-count" role="status">''' + str(len(groups)) + ''' melodiar og slåttar</p>
<ul class="melodi-list">''' + '\n'.join(rows) + '</ul>'
