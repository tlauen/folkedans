#!/usr/bin/env python3
"""Bygg alt isolert, valider, og oppdater berre ferdige, endra utdata."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def ignored(directory, names):
    excluded = {'.git', 'node_modules', '__pycache__', '.DS_Store', '.venv', '_site'}
    if Path(directory) == ROOT / 'balladearkiv':
        return [name for name in names if name not in {'balladearkivet', 'balladearkivet.zip'} and not name.endswith('.py')]
    return [name for name in names if name in excluded]


def outputs(root):
    files = [path for path in root.rglob('*.html') if not path.is_relative_to(root / 'balladearkiv') and not path.is_relative_to(root / 'node_modules')]
    files.extend((root / 'ballade/arkiv').rglob('*'))
    files.extend(root / name for name in ['ballade/sok.json', 'ballade/sok-titlar.json', 'ballade/urlar.json', 'ballade/genererte-sider.json', 'innhald/innhald.json', 'balladearkiv/lokal-kontroll.json'])
    return sorted({path.relative_to(root) for path in files if path.is_file()})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Kontroller at innsjeka utdata er oppdaterte, utan å endre filer.')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='folkedans-bygg-') as directory:
        stage = Path(directory) / 'folkedans'
        shutil.copytree(ROOT, stage, ignore=ignored)
        for script in ['balladearkiv/bygg_lokalt.py', 'balladearkiv/lag_sok.py', 'verktoy/bygg_ballade_urlar.py', 'verktoy/bygg_felles.py', 'verktoy/kontroller.py']:
            subprocess.run([sys.executable, str(stage / script)], cwd=stage, check=True)
        changed = [relative for relative in outputs(stage) if not (ROOT / relative).exists() or (ROOT / relative).read_bytes() != (stage / relative).read_bytes()]
        if args.check:
            if changed:
                raise SystemExit('Genererte filer er utdaterte. Køyr python3 verktoy/bygg.py:\n' + '\n'.join(map(str, changed[:30])))
            print('OK: isolert gjenbygging er byte-identisk.')
            return
        # Alle byggjesteg og kontrollar er ferdige før arbeidskopien blir rørt.
        for relative in changed:
            destination = ROOT / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            temp = destination.with_name(destination.name + '.bygg-tmp')
            shutil.copyfile(stage / relative, temp)
            temp.replace(destination)
        print(f'Oppdaterte {len(changed)} filer etter vellukka kontroll.')


if __name__ == '__main__':
    main()
