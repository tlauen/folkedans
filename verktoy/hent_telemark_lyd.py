"""Sikre offentlege originalopptak og etterprøvbare kjeldeopplysningar.

Køyr på nytt for å kontrollere/nedlaste manglande filer. Eksisterande originalar
blir sjekka mot kontrollsummen; dei blir aldri overskrivne automatisk.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import subprocess
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://folkemusikkarkivet.net/telemark/index.php/ballader/'
FOLDER = ROOT / 'lydopptak/telemark'
MANIFEST = ROOT / 'redaksjon/data/lydopptak.json'


def curl(url, output):
    subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error', '--retry', '2', '--max-time', '120', '--output', str(output), url], check=True)


def main():
    FOLDER.mkdir(parents=True, exist_ok=True)
    source = subprocess.run(['curl', '-fsSL', '--max-time', '30', SOURCE], check=True, capture_output=True).stdout
    existing = {r['id']: r for r in json.loads(MANIFEST.read_text())['recordings']} if MANIFEST.exists() else {}
    items = []
    for a in BeautifulSoup(source, 'html.parser').find_all('a', href=True):
        url = a['href']
        if not urlsplit(url).path.lower().endswith('.mp3'):
            continue
        if urlsplit(url).hostname != 'folkemusikkarkivet.net' or not url.startswith('https://'):
            raise ValueError('Uventa lydkjelde')
        text = a.get_text(' ', strip=True)
        match = re.fullmatch(r'(.+), (.+), (.+)\. ([A-F])0*(\d+)', text)
        if not match:
            raise ValueError('Ukjend oppføring: ' + text)
        ident = 'telemark-' + sha256(url.encode()).hexdigest()[:16]
        items.append(dict(id=ident, title=match[1], singer=match[2], place=match[3], tsb=match[4]+match[5].zfill(3), source_url=url, source_page=SOURCE, source_label=text))
    if len(items) != 102 or len({r['id'] for r in items}) != len(items):
        raise ValueError('Opptakslista er endra; vurder kjelda før ny import')

    def download(item):
        file = FOLDER / (item['id'] + '.mp3')
        old = existing.get(item['id'])
        if not file.exists():
            temporary = file.with_suffix('.part')
            curl(item['source_url'], temporary)
            temporary.rename(file)
        data = file.read_bytes()
        if not (data.startswith(b'ID3') or data[:1] == b'\xff') or len(data) < 1000:
            raise ValueError('Fila er ikkje eit MP3-opptak: ' + str(file))
        checksum = sha256(data).hexdigest()
        if old and old['sha256'] != checksum:
            raise ValueError('Ein lagra original er endra: ' + str(file))
        if len(data) >= 100 * 1024**2:
            raise ValueError('Fila er for stor for vanleg GitHub-lagring')
        return {**item, 'file_path': file.relative_to(ROOT).as_posix(), 'file_url': 'https://raw.githubusercontent.com/tlauen/folkedans/main/' + file.relative_to(ROOT).as_posix(), 'sha256': checksum, 'bytes': len(data), 'retrieved_at': old['retrieved_at'] if old else datetime.now(timezone.utc).isoformat()}

    with ThreadPoolExecutor(max_workers=4) as pool:
        recordings = list(pool.map(download, items))
    manifest = dict(schema_version=1, source_page=SOURCE, rights_basis='Folkemusikkarkivet i Telemark opplyser at opptaka på kjeldesida har falle i det fri.', recordings=recordings)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(f"Sikra {len(recordings)} originalopptak, {sum(r['bytes'] for r in recordings)/1024**2:.1f} MiB; største fil {max(r['bytes'] for r in recordings)/1024**2:.1f} MiB.")


if __name__ == '__main__':
    main()
