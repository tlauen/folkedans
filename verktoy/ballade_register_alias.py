"""Samle like balladelister utan å miste særskilde oppskrifter."""
import re
from urllib.parse import urljoin
from bs4 import BeautifulSoup


def register_aliases(archive, titles):
    def texts(path):
        doc = BeautifulSoup((archive / path).read_text(), 'html.parser')
        return {target.replace('_fnote.html', '.html')
                for link in doc.select('a[href]')
                if (target := urljoin(path, link['href'])).startswith('tekster_html/')}

    by_tsb = {}
    by_texts = {}
    for item in titles:
        code = item['tsb'].upper().replace('TSB ', '')
        variants = texts(item['path'])
        by_tsb.setdefault(code, []).append((item['path'], variants))
        if variants:
            by_texts.setdefault(frozenset(variants), []).append(item['path'])
    aliases = {}
    for file in sorted((archive / 'lister').rglob('variantar_*.html')):
        path = file.relative_to(archive).as_posix()
        code = re.fullmatch(r'variantar_([a-f]\d{3})', file.stem)
        if not code:
            continue
        variants = texts(path)
        for target, canonical_variants in by_tsb.get(code[1].upper(), []):
            if variants and variants == canonical_variants:
                aliases[path] = target
                break
    # Gruppe- og emneregister kan òg ha eigne kopiar av balladelista.
    # Slå berre saman når heile oppskriftssettet har eitt eintydig mål.
    for folder in ('tsbalfa_titler', 'tema_titler'):
        for file in sorted((archive / 'lister' / folder).glob('tittel_*.html')):
            path = file.relative_to(archive).as_posix()
            targets = by_texts.get(frozenset(texts(path)), [])
            if len(targets) == 1:
                aliases[path] = targets[0]
    return aliases
