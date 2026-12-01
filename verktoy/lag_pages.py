"""Lag ei rein GitHub Pages-utgåve med berre offentlege nettsidefiler."""
from pathlib import Path
import argparse
import shutil

PUBLIC = {'ballade', 'bilbokvadi', 'bilete', 'delar', 'innhald', 'kjelder', 'om', 'pdf', 'skript', 'song', 'stilar'}
ROOT = Path(__file__).resolve().parents[1]


def stage(destination):
    destination = Path(destination).resolve()
    if destination == ROOT or ROOT.is_relative_to(destination) or destination.is_relative_to(ROOT):
        raise ValueError('Utgåvemappa må vere ei eiga mappe')
    destination.mkdir(parents=True, exist_ok=True)
    for name in PUBLIC:
        shutil.copytree(ROOT / name, destination / name, dirs_exist_ok=True,
                        ignore=shutil.ignore_patterns('Norsk folkemusikkarkiv  - vokal',
                                                     'Jonsson_Bengt_R-The_Types_of_the_Scandinavian_Medieval_Ballad.pdf'))
    # Berre dei redaksjonelt valde NFM-opptaka, aldri heile originalmappa.
    shutil.copytree(ROOT / 'lydopptak/norsk-folkemusikksamling',
                    destination / 'lydopptak/norsk-folkemusikksamling', dirs_exist_ok=True)
    archive = ROOT / 'balladearkiv'
    for name in ['balladearkivet', 'balladearkivet.zip']:
        source = archive / name
        if source.is_dir():
            shutil.copytree(source, destination / 'balladearkiv' / name, dirs_exist_ok=True)
        elif source.is_file():
            (destination / 'balladearkiv').mkdir(exist_ok=True)
            shutil.copy2(source, destination / 'balladearkiv' / name)
    for source in ROOT.iterdir():
        if source.is_file() and (source.name in {'CNAME', '.nojekyll'} or source.suffix in {'.html', '.css', '.js', '.json', '.csv', '.ico', '.txt', '.svg', '.png'}):
            if source.name in {'package.json', 'package-lock.json', 'requirements.txt'}:
                continue
            shutil.copy2(source, destination / source.name)
    # App, innloggingsdata, byggjeverktøy og testar er ikkje del av nettsida.
    for path in destination.rglob('*'):
        if path.is_symlink():
            raise ValueError('Symbolske lenkjer er ikkje tillatne i utgåva')
    print('Offentleg nettside klar for GitHub Pages.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination')
    stage(parser.parse_args().destination)
