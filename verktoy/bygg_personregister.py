"""Bygg tre statiske register med oppskrifter og originale kjeldeopplysningar."""
from collections import defaultdict
from html import escape
from pathlib import Path
from delingsmetadata import archive_template
from geografi import collect, sort_key
from personregister import ROLES, entry, add_reference, collector_entry, COLLECTOR_ALIASES, COLLECTOR_EVIDENCE
from register_sider import page, linked_list, record_list, publish

ROOT = Path(__file__).resolve().parents[1]


def main():
    records = collect(ROOT)
    for row in records:
        add_reference(ROOT, row)
    template = archive_template((ROOT / 'ballade/index.html').read_text())
    outputs, overview = {}, {}
    for role, (directory, title) in ROLES.items():
        base = '/ballade/' + directory + '/'
        groups = defaultdict(list)
        for row in records:
            groups[(collector_entry(row[role]) if role == 'collector' else entry(role, row[role]))[1]].append(row)
        entries = []
        ordered = sorted(groups.items(), key=lambda item: sort_key((collector_entry(item[1][0][role]) if role == 'collector' else entry(role, item[1][0][role]))[0]))
        for url, rows in ordered:
            name = min(((collector_entry(row[role]) if role == 'collector' else entry(role, row[role]))[0] for row in rows), key=lambda value: (not value[:1].isupper(), value))
            entries.append((name, url, len(rows)))
            intro = '<p>' + str(len(rows)) + ' oppskrifter. Dei opphavlege opplysningane står under kvar oppskrift.</p>'
            if role == 'collector':
                forms = sorted({row[role] for row in rows})
                intro += '<p>Namneformer i kjelda: ' + escape('; '.join(forms)) + '.</p>'
                if any(form.strip(' ,.;') in COLLECTOR_ALIASES for form in forms):
                    evidence = next(row['url'] for row in records if row['source'] == COLLECTOR_EVIDENCE)
                    intro += '<p>Namnekoplinga er avleidd frå <a href="' + evidence + '">ei oppskrift med «Sophus Bugge» som oppskrivar og «NFS S. Bugge» i signaturen</a>. Originalformene er bevarte.</p>'
            outputs[url] = page(template, name, intro + record_list(rows), [(title, base), (name, url)])
        intro = '<p>Alle ' + str(len(records)) + ' oppskriftene er med. Vel ei oppføring for å sjå balladar og oppskrifter.</p>'
        if role == 'reference':
            intro += '<p>Registeret brukar den første merkte kjeldetilvisinga (signaturen) i dei utfyllande opplysningane. Arkivforkortingar, utvalde delsamlingar og boktitlar er grupperte; full signatur følgjer kvar oppskrift. Andre tilvisingar er samla særskilt. Registeret omfattar ikkje alle litteraturtilvisingar i friteksten.</p>'
        elif role == 'collector':
            intro += '<p>Dokumenterte namneformer er samla; S. Bugge og S.Bugge ligg under Sophus Bugge. Grunnlaget er lenkja frå personoppføringa. Andre initialar, usikre namn og samansette oppføringar står kvar for seg.</p>'
        else:
            intro += '<p>Namneformene følgjer kjelda. Initialar og fulle namn kan stå kvar for seg. Usikre namn, fleire personar og opplysningar om slektskap er bevarte som eigne oppføringar; registeret stadfestar ikkje personidentitet.</p>'
        intro += '<label for="register-filter">Filtrer oppføringar</label> <input id="register-filter" type="search" autocomplete="off"><p id="register-status" role="status"></p>'
        listing = linked_list(entries).replace('<ul ', '<ul id="register-liste" ', 1)
        outputs[base] = page(template, title, intro + listing + '<script src="/ballade/register-filter.js" defer></script>', [(title, base)])
        overview[role] = [{'name': name, 'url': url, 'count': count} for name, url, count in entries]
    # Behald eksisterande inngangslenkjer til dei samanslegne namneformene.
    for alias in COLLECTOR_ALIASES:
        old_url = entry('collector', alias)[1]
        name, url = collector_entry(alias)
        rows = [row for row in records if entry('collector', row['collector'])[1] == old_url]
        outputs[old_url] = page(template, alias, '<p>Denne namneforma er samla under <a href="' + url + '">' + escape(name) + '</a>.</p>' + record_list(rows), [('Oppskrivarar og innsamlarar', '/ballade/oppskrivarar/'), (alias, old_url)])
    publish(ROOT, outputs, 'ballade/personregister.json', {'total': len(records), 'registers': overview})
    print(f'Bygde {len(outputs)} registersider for {len(records)} oppskrifter.')


if __name__ == '__main__':
    main()
