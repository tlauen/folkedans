"""Bygg statiske inngangssider og URL-kart frå det historiske arkivet."""
import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import urljoin

root = Path(__file__).resolve().parents[1] / 'ballade'
data = json.loads((root / 'sok.json').read_text())
routes = {}
def slug(text):
    text = text.lower().replace('æ', 'ae').replace('ø', 'o')
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '_', text).strip('_')

routes['lister/alfatitler.html'] = 'alfabetisk'
routes['lister/tsbtitler.html'] = 'tsb'
routes['lister/tema_titler/tsb_tema.html'] = 'tema'
for letter, name in zip('abcdef', ['naturmytiske', 'legendeviser', 'historiske', 'riddarballadar', 'kjempe_og_trollballadar', 'skjemteballadar']):
    routes[f'lister/tsbalfa_titler/titler_{letter}.html'] = f'gruppe/{name}'
used = set(routes.values())
for item in data['titles']:
    name = slug(item['title'])
    if name in used:
        name += '_' + slug(item['tsb'])
    assert name not in used, name
    used.add(name)
    routes[item['path']] = name
    source = (root / 'arkiv' / item['path']).read_text()
    for target, number in re.findall(r'href=["\']([^"\']+)["\'][^>]*>\s*variant\s+(\d+)', source, re.I):
        path = urljoin(item['path'], target)
        routes.setdefault(path, f'{name}/variant{number}')
# Give supplementary registers and information pages stable paths too.
for file in sorted((root / 'arkiv').rglob('*.html')):
    path = file.relative_to(root / 'arkiv').as_posix()
    if path.endswith('_fnote.html'):
        continue
    if path.startswith('tekster_html/') and path not in routes:
        source = file.read_text()
        heading = re.search(r'<h2[^>]*>(.*?)</h2>', source, re.I | re.S)
        title = re.sub(r'<[^>]+>', '', heading[1]) if heading else file.stem
        routes[path] = slug(title) + '_' + file.stem.split('_')[0] + '/variant' + str(int(file.stem.split('_')[-1]))
    routes.setdefault(path, 'register/' + path.removesuffix('.html'))
for path, url in list(routes.items()):
    notes = path.replace('.html', '_fnote.html')
    if (root / 'arkiv' / notes).exists():
        routes[notes] = url
assert routes['tekster_html/a/a047_008.html'] == 'agnete_og_havmannen/variant1'
(root / 'urlar.json').write_text(json.dumps(routes, ensure_ascii=False, indent=2) + '\n')
template = (root / 'index.html').read_text()
for path, url in routes.items():
    template = template.replace('/ballade/?side=' + path, '/ballade/' + url + '/')
(root / 'index.html').write_text(template)
for path, url in routes.items():
    if path.endswith('_fnote.html'):
        continue
    destination = root / url / 'index.html'
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(template.replace('<body>', '<body data-arkivside="' + path + '">'))
print(f'Bygde {len(set(routes.values()))} adresser.')
