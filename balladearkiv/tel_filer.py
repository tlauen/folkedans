#!/usr/bin/env python3
"""Independent CDX inventory; never writes downloader state or mirror files."""
import collections
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import time
from urllib.parse import urlencode, urlsplit
import hent

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'teljing'
PARAMS = dict(url='www.dokpro.uio.no/ballader/', matchType='prefix', output='json', filter='statuscode:200', collapse='urlkey', showResumeKey='true', limit=1000)

def parse_page(data):
    if not isinstance(data, list) or not data or 'original' not in data[0]:
        raise ValueError('Uventa CDX-format; resultatet blir ikkje rekna som fullstendig.')
    header = data[0]
    rows = []
    resume = None
    for row in data[1:]:
        if not row:
            continue
        if len(row) == 1:
            resume = row[0]
        elif len(row) == len(header):
            rows.append(dict(zip(header, row)))
        else:
            raise ValueError('Uventa CDX-rad')
    return rows, resume

def local_inventory():
    state = json.loads((ROOT / 'status.json').read_text())
    good = {u for u, e in state.items() if e['ok']}
    known = set(state)
    for u in good:
        p = hent.RAW / hent.local(u)
        if p.exists() and p.suffix.lower() in ('.html', '.htm', '.css'):
            known.update(hent.links(hent.decode(p.read_bytes()), u))
    return good, known

def save_report(entries, complete, message, pages):
    good, known = local_inventory()
    indexed = set(entries)
    groups = collections.Counter()
    for u in indexed:
        parts = urlsplit(u).path.split('/')
        groups[parts[2] if len(parts) > 2 and parts[2] else '(rot)'] += 1
    report = dict(updated_utc=datetime.now(timezone.utc).isoformat(), cdx_complete=complete,
                  message=message, cdx_pages=pages, archived_ballader_urls=len(indexed),
                  local_downloaded=len(good), local_discovered=len(known),
                  combined_known=len(indexed | known), by_directory=dict(sorted(groups.items())),
                  scope='Unique normalised URLs under dokpro.uio.no/ballader/ with a publicly indexed HTTP 200 capture, across all dates. Includes pages outside the old 1997 archive. Assets outside /ballader/ are only included in local_discovered. An indexed capture does not guarantee successful download today.')
    tmp = OUT / 'resultat.tmp'
    tmp.write_text(json.dumps(report, ensure_ascii=False, indent=2))
    tmp.replace(OUT / 'resultat.json')
    status = 'FERDIG' if complete else 'UFERDIG'
    lines = [f'Teljing: {status}', f'Oppdatert (UTC): {report["updated_utc"]}', message,
             f'Unike arkiverte adresser under /ballader/: {len(indexed)}',
             f'Ferdig lesne registerpuljar: {pages}', f'Filer henta av nedlastaren: {len(good)}',
             f'Adresser oppdaga av nedlastaren: {len(known)}', f'Unike adresser frå begge kjeldene: {len(indexed | known)}', '',
             'Tal per undermappe i Wayback-registeret:']
    lines.extend(f'  {k}: {v}' for k,v in sorted(groups.items()))
    lines += ['', 'Teljinga omfattar alle arkivdatoar og heile /ballader/-området, også sider utanfor 1997-arkivet.',
              'Fleire opptak og HTTP/HTTPS av same adresse blir ikkje talde fleire gonger.',
              'Dette er eit adressetal, ikkje garanti for at alle filene kan hentast.',
              'Det eksakte talet for berre sider nådde frå arkiv_gml.html er ukjent til lenkjekartlegginga er ferdig.']
    (OUT / 'FRAMDRIFT.txt').write_text('\n'.join(lines)+'\n')
    (OUT / 'adresser.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2))
    print(f'{status}: {len(indexed)} arkivadresser; {pages} registerpuljar. {message}', flush=True)

def main():
    OUT.mkdir(exist_ok=True)
    entries = {}
    resume = None
    seen_keys = set()
    page = 0
    while True:
        path = OUT / f'cdx-{page:05d}.json'
        params = dict(PARAMS)
        if resume:
            params['resumeKey'] = resume
        request = 'https://web.archive.org/cdx/search/cdx?' + urlencode(params)
        (OUT / f'cdx-{page:05d}.url.txt').write_text(request+'\n')
        if not path.exists():
            for attempt in range(6):
                save_report(entries, False, f'Hentar registerpulje {page+1}, forsøk {attempt+1}.', page)
                tmp = path.with_suffix('.part')
                result = subprocess.run(['curl','-sS','-L','--connect-timeout','15','--max-time','90','-o',str(tmp),'-w','%{http_code}',request], capture_output=True, text=True)
                try:
                    if result.returncode or result.stdout != '200':
                        raise ValueError(result.stdout + ' ' + result.stderr[-250:])
                    parse_page(json.loads(tmp.read_text()))
                    tmp.replace(path)
                    break
                except (ValueError, OSError) as exc:
                    tmp.unlink(missing_ok=True)
                    if attempt == 5:
                        save_report(entries, False, f'Stansa etter seks mislukka forsøk: {exc}. Køyr skriptet igjen for å halde fram.', page)
                        return
                    delay = min(300, 30 * 2**attempt)
                    save_report(entries, False, f'Registeret svarar ikkje: {exc}. Nytt forsøk om {delay} sekund.', page)
                    time.sleep(delay)
        rows, next_key = parse_page(json.loads(path.read_text()))
        for row in rows:
            u = hent.canonical(row['original'])
            if u and urlsplit(u).path.startswith('/ballader/'):
                entries.setdefault(u, row)
        page += 1
        if next_key and next_key in seen_keys:
            save_report(entries, False, 'Registeret gjentok framhaldsnøkkelen. Teljinga er ikkje fullstendig.', page)
            return
        save_report(entries, not next_key, 'Heile registersvaret er lese.' if not next_key else 'Fleire registerpuljar står att.', page)
        if not next_key:
            return
        seen_keys.add(next_key)
        resume = next_key
        time.sleep(5)

if __name__ == '__main__':
    main()
