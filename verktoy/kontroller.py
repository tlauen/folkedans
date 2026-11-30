"""Kontroller alle publiserte lokale filmål og genererte balladeadresser."""
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('href', 'src', 'background', 'action') and value:
                self.links.append(value)
            if key == 'id':
                self.ids.append(value)


def main():
    errors = []
    count = references = 0
    existing = {path.relative_to(ROOT).as_posix() for path in ROOT.rglob("*") if path.is_file()}
    for path in sorted(ROOT.rglob('*.html')):
        relative = path.relative_to(ROOT).as_posix()
        if relative.startswith(('balladearkiv/', 'ballade/arkiv/', 'node_modules/', 'redaksjon/')):
            continue
        text = path.read_text()
        scan = Links()
        scan.feed(text)
        count += 1
        for identity, n in Counter(scan.ids).items():
            if n > 1:
                errors.append(f'{relative}: duplikat-ID {identity}')
        for value in scan.links:
            parts = urlsplit(urljoin('https://local.test/' + relative, value))
            if parts.hostname != 'local.test':
                continue
            references += 1
            name = unquote(parts.path.lstrip('/'))
            candidates = {name, name.rstrip('/') + '/index.html' if name else 'index.html'}
            if not Path(name).suffix:
                candidates.add(name + '.html')
            # Eksakt namnkontroll gir same resultat på macOS og Linux.
            if not candidates & existing:
                errors.append(f'{relative}: manglar {value}')
    manifest = json.loads((ROOT / 'ballade/genererte-sider.json').read_text())
    for retired in manifest.get('retired', []):
        if (ROOT / 'ballade' / retired / 'index.html').exists():
            errors.append(f'Utgått side ligg att: {retired}')
    expected = set(manifest['pages']) | set(manifest['aliases'])
    for path in (ROOT / 'ballade').rglob('index.html'):
        if path.is_relative_to(ROOT / 'ballade/arkiv') or path == ROOT / 'ballade/index.html':
            continue
        relative = path.parent.relative_to(ROOT / 'ballade').as_posix()
        text = path.read_text()
        if relative not in expected:
            errors.append(f'Ukjend generert side: {relative}')
        if relative in manifest['pages'] and ('data-arkivside=' in text or 'id="ballade-framside"' in text):
            errors.append(f'Gamal sidemal: {relative}')
    for relative in expected:
        if not (ROOT / 'ballade' / relative / 'index.html').is_file():
            errors.append(f'Manglar generert side: {relative}')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'OK: {count} HTML-sider, {references} lokale referansar, {len(manifest["pages"])} balladesider og {len(manifest["aliases"])} vidaresendingar.')


if __name__ == '__main__':
    main()
