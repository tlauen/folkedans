#!/usr/bin/env python3
"""Bygg alt isolert, valider, og oppdater berre ferdige, endra utdata."""
import argparse
import hashlib
import os
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def ignored(directory, names):
    excluded = {'.git', 'node_modules', '__pycache__', '.DS_Store', '.venv', '_site'}
    if Path(directory) == ROOT:
        excluded.update({'redaksjon', 'lydopptak'})
    if Path(directory) == ROOT / 'ballade':
        excluded.update({'Jonsson_Bengt_R-The_Types_of_the_Scandinavian_Medieval_Ballad.pdf', 'Norsk folkemusikkarkiv  - vokal'})
    if Path(directory) == ROOT / 'balladearkiv':
        return [name for name in names if name not in {'balladearkivet', 'balladearkivet.zip'} and not name.endswith('.py')]
    return [name for name in names if name in excluded]


def copy_feedback_history(source, destination):
    # The editorial app is excluded from staging, but old scansion identities must survive.
    relative = Path('redaksjon/data/skandering.json')
    for name in ['publisert-folkedans.json', 'turdans-pilot.json', 'turdansar.json', 'dansevisur.json', 'kjeldekoplingar.json']:
        data = source / 'redaksjon/data' / name
        if data.exists():
            target = destination / 'redaksjon/data' / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(data, target)
    history = source / relative
    if history.exists():
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(history, target)


def outputs(root):
    files = [path for path in root.rglob('*.html') if not path.is_relative_to(root / 'balladearkiv') and not path.is_relative_to(root / 'node_modules')]
    files.extend((root / 'ballade/arkiv').rglob('*'))
    files.extend((root / 'skript/kjelder/lister').glob('*.csv'))
    files.extend((root / 'melodi/data').glob('*.json'))
    files.extend((root / 'melodi/data').glob('*.musicxml'))
    files.extend((root / 'melodi').glob('*/heile-songen/**/*.json'))
    files.extend((root / 'melodi').glob('*/heile-songen/**/*.musicxml'))
    files.extend(root / name for name in ['skript/skandering.js', 'stilar/skandering.css'])
    files.append(root / 'skript/kjelder/melodiar.js')
    files.append(root / 'redaksjon/data/melodiar.json')
    files.append(root / 'redaksjon/data/skandering.json')
    files.append(root / 'redaksjon/data/sideinnhald.json.gz')
    files.extend(root / name for name in ['ballade/personregister.json', 'ballade/tilgjenge-oversyn.json', 'ballade/geografi/oversyn.json', 'ballade/sok.json', 'ballade/sok-titlar.json', 'ballade/sok-oppskrifter.json', 'ballade/urlar.json', 'ballade/genererte-sider.json', 'innhald/innhald.json', 'balladearkiv/lokal-kontroll.json'])
    return sorted({path.relative_to(root) for path in files if path.is_file()})



def input_snapshot():
    """Registrer redigerbare kjelder utan å lese store nedlastingsfiler."""
    snapshot = {}
    extensions = {'.html', '.json', '.py', '.md', '.css', '.js', '.txt', '.yml', '.yaml'}
    for directory, folders, names in os.walk(ROOT):
        skipped = set(ignored(directory, folders + names))
        folders[:] = [name for name in folders if name not in skipped]
        for name in names:
            path = Path(directory) / name
            if name in skipped or path.suffix not in extensions:
                continue
            snapshot[path.relative_to(ROOT)] = hashlib.sha256(path.read_bytes()).digest()
    history = ROOT / 'redaksjon/data/skandering.json'
    if history.exists():
        snapshot[history.relative_to(ROOT)] = hashlib.sha256(history.read_bytes()).digest()
    return snapshot


def ensure_unchanged(before):
    after = input_snapshot()
    changed = sorted(path for path in before.keys() | after.keys() if before.get(path) != after.get(path))
    if changed:
        raise SystemExit('Filer vart endra medan bygginga køyrde. Endringane dine er bevarte; bygg på nytt:\n' + '\n'.join(map(str, changed[:30])))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Kontroller at innsjeka utdata er oppdaterte, utan å endre filer.')
    args = parser.parse_args()
    before = input_snapshot()
    with tempfile.TemporaryDirectory(prefix='folkedans-bygg-') as directory:
        stage = Path(directory) / 'folkedans'
        shutil.copytree(ROOT, stage, ignore=ignored)
        copy_feedback_history(ROOT, stage)
        for script in ['balladearkiv/bygg_lokalt.py', 'balladearkiv/lag_sok.py', 'verktoy/bygg_ballade_urlar.py', 'verktoy/bygg_lyd.py', 'verktoy/bygg_geografi.py', 'verktoy/bygg_personregister.py', 'verktoy/bygg_balladesok.py', 'verktoy/bygg_melodiar.py', 'verktoy/bygg_folkedans.py', 'verktoy/bygg_skandering.py', 'verktoy/bygg_endringslogg.py', 'verktoy/bygg_felles.py', 'verktoy/sideinnhald.py', 'verktoy/kontroller.py']:
            subprocess.run([sys.executable, str(stage / script)], cwd=stage, check=True)
        changed = [relative for relative in outputs(stage) if not (ROOT / relative).exists() or (ROOT / relative).read_bytes() != (stage / relative).read_bytes()]
        retired = json.loads((stage / 'ballade/genererte-sider.json').read_text()).get('retired', [])
        removed = [ROOT / 'ballade' / name / 'index.html' for name in retired if (ROOT / 'ballade' / name / 'index.html').exists()]
        if args.check:
            if changed or removed:
                raise SystemExit('Genererte filer er utdaterte. Køyr python3 verktoy/bygg.py:\n' + '\n'.join(map(str, changed[:30])))
            print('OK: isolert gjenbygging er byte-identisk.')
            return
        # Ikkje skriv ein gammal arbeidskopi over samtidige redigeringar.
        ensure_unchanged(before)
        # Alle byggjesteg og kontrollar er ferdige før arbeidskopien blir rørt.
        for relative in changed:
            destination = ROOT / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            temp = destination.with_name(destination.name + '.bygg-tmp')
            shutil.copyfile(stage / relative, temp)
            temp.replace(destination)
        for file in removed:
            file.unlink()
            directory = file.parent
            while directory != ROOT / 'ballade' and not any(directory.iterdir()):
                directory.rmdir()
                directory = directory.parent
        print(f'Fjerna {len(removed)} utgåtte filer.')
        print(f'Oppdaterte {len(changed)} filer etter vellukka kontroll.')


if __name__ == '__main__':
    main()
