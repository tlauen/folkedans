"""Bygg tre statiske register med oppskrifter og originale kjeldeopplysningar."""
from collections import defaultdict
from html import escape
from pathlib import Path
from geografi import collect, sort_key
from personregister import ROLES, entry, add_reference
from register_sider import page, linked_list, record_list, publish

ROOT = Path(__file__).resolve().parents[1]


def main():
    records = collect(ROOT)
    for row in records:
        add_reference(ROOT, row)
    template = (ROOT / 'ballade/index.html').read_text()
    outputs, overview = {}, {}
    for role, (directory, title) in ROLES.items():
        base = '/ballade/' + directory + '/'
        groups = defaultdict(list)
        for row in records:
            groups[entry(role, row[role])[1]].append(row)
        entries = []
        ordered = sorted(groups.items(), key=lambda item: sort_key(entry(role, item[1][0][role])[0]))
        for url, rows in ordered:
            name = min((entry(role, row[role])[0] for row in rows), key=lambda value: (not value[:1].isupper(), value))
            entries.append((name, url, len(rows)))
            intro = '<p>' + str(len(rows)) + ' oppskrifter. Dei opphavlege opplysningane står under kvar variant.</p>'
            outputs[url] = page(template, name, intro + record_list(rows), [(title, base), (name, url)])
        intro = '<p>Alle ' + str(len(records)) + ' oppskriftene er med. Vel ei oppføring for å sjå balladar og variantar.</p>'
        if role == 'reference':
            intro += '<p>Registeret brukar den første merkte kjeldetilvisinga (signaturen) i dei utfyllande opplysningane. Arkivforkortingar, utvalde delsamlingar og boktitlar er grupperte; full signatur følgjer kvar oppskrift. Andre tilvisingar er samla særskilt. Registeret omfattar ikkje alle litteraturtilvisingar i friteksten.</p>'
        else:
            intro += '<p>Namneformene følgjer kjelda. Initialar og fulle namn kan stå kvar for seg. Usikre namn, fleire personar og opplysningar om slektskap er bevarte som eigne oppføringar; registeret stadfestar ikkje personidentitet.</p>'
        intro += '<label for="register-filter">Filtrer oppføringar</label> <input id="register-filter" type="search" autocomplete="off"><p id="register-status" role="status"></p>'
        listing = linked_list(entries).replace('<ul ', '<ul id="register-liste" ', 1)
        outputs[base] = page(template, title, intro + listing + '<script src="/ballade/register-filter.js" defer></script>', [(title, base)])
        overview[role] = [{'name': name, 'url': url, 'count': count} for name, url, count in entries]
    publish(ROOT, outputs, 'ballade/personregister.json', {'total': len(records), 'registers': overview})
    print(f'Bygde {len(outputs)} registersider for {len(records)} oppskrifter.')


if __name__ == '__main__':
    main()
