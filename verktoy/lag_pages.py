"""Lag ei rein GitHub Pages-utgåve med berre offentlege nettsidefiler."""
from pathlib import Path
import argparse
from html import escape
import re
import shutil
from urllib.parse import urlencode

PUBLIC = {'endringslogg', 'ballade', 'bilbokvadi', 'bilete', 'delar', 'folkedanspedia', 'innhald', 'kjelder', 'melodi', 'om', 'pdf', 'skript', 'song', 'stilar'}
ROOT = Path(__file__).resolve().parents[1]


def feedback_link(content, record_url):
    query = urlencode({"oppskrift": record_url})
    block = (
        '<section class="ballade-bidra" aria-labelledby="bidrag-oppskrift-tittel">'
        '<div><h2 id="bidrag-oppskrift-tittel">Bidra med kunnskapen din</h2>'
        '<p>Føreslå endringar, meld feil eller bidra med opplysningar om oppskrifta.</p></div>'
        '<a class="ballade-bidra-knapp" href="'
        + escape("https://folkedans-redaksjon.vercel.app/bidra?" + query, quote=True)
        + '">Send bidrag eller tilbakemelding</a></section>'
    )
    content = re.sub(r'<section class="ballade-bidra" aria-labelledby="bidrag-tittel">.*?</section>', '', content, flags=re.S)
    return re.sub(r'<p class="ballade-bidra">.*?</p>|<section class="ballade-bidra" aria-labelledby="bidrag-oppskrift-tittel">.*?</section>', lambda _: block, content, flags=re.S)


def add_feedback_links(archive):
    for page in Path(archive).glob("*/oppskrift*/index.html"):
        record_path = page.relative_to(archive).parent.as_posix()
        record_url = "/ballade/" + record_path + "/"
        content = page.read_text()
        updated = feedback_link(content, record_url)
        if updated != content:
            page.write_text(updated)


def stage(destination):
    destination = Path(destination).resolve()
    if destination == ROOT or ROOT.is_relative_to(destination) or destination.is_relative_to(ROOT):
        raise ValueError('Utgåvemappa må vere ei eiga mappe')
    destination.mkdir(parents=True, exist_ok=True)
    for name in PUBLIC:
        source = ROOT / name
        if not source.is_dir():
            print('Hoppar over manglande offentleg mappe: ' + name)
            continue
        shutil.copytree(source, destination / name, dirs_exist_ok=True,
                        ignore=shutil.ignore_patterns('Norsk folkemusikkarkiv  - vokal',
                                                     'Jonsson_Bengt_R-The_Types_of_the_Scandinavian_Medieval_Ballad.pdf'))
    add_feedback_links(destination / 'ballade')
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
    from sideinnhald import pages, prepare
    for page, url in pages(destination):
        prepare(page, url)
    # App, innloggingsdata, byggjeverktøy og testar er ikkje del av nettsida.
    for path in destination.rglob('*'):
        if path.is_symlink():
            raise ValueError('Symbolske lenkjer er ikkje tillatne i utgåva')
    print('Offentleg nettside klar for GitHub Pages.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination')
    stage(parser.parse_args().destination)
