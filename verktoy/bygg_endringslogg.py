"""Bygg den offentlege endringsloggen frå korte, redaksjonelle oppføringar."""
import json
from pathlib import Path
from datetime import date
from html import escape
ROOT=Path(__file__).resolve().parents[1]
MONTHS=['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember']

def render(entries):
    sections=[]
    for site,label in [('folkedans','Folkedans.net'),('balladearkivet','Balladearkivet')]:
        items=[]
        for entry in sorted(entries,key=lambda x:x['date'],reverse=True):
            if entry['site'] not in [site,'felles']:continue
            day=date.fromisoformat(entry['date'])
            stamp=f'{day.day}. {MONTHS[day.month-1]} {day.year}'
            marker=' <span class="logg-rekonstruert">Rekonstruert</span>' if entry['reconstructed'] else ''
            text=''.join('<li>'+escape(item)+'</li>' for item in entry['items'])
            link=entry.get('link');more='<p><a href="'+escape(link['url'],quote=True)+'">'+escape(link['label'])+'</a></p>' if link else ''
            items.append('<li class="logg-oppforing"><p class="logg-dato"><time datetime="'+entry['date']+'">'+stamp+'</time>'+marker+'</p><h3>'+escape(entry['title'])+'</h3><ul>'+text+'</ul>'+more+'</li>')
        sections.append('<section id="'+site+'" data-logg-site="'+site+'"><h2>'+label+'</h2><ol class="logg-liste">'+''.join(items)+'</ol></section>')
    return '<div data-endringslogg-innhald><div class="logg-faner" data-logg-faner hidden></div><p class="logg-forklaring">Eldre oppføringar er rekonstruerte. Datoane kjem frå endringshistorikken og kan vere tidlegare enn publiseringa. Mindre rettingar er samla.</p>'+''.join(sections)+'</div>'

def main():
    entries=json.loads((ROOT/'innhald/endringslogg.json').read_text())['entries']
    ids=[x['id'] for x in entries];assert len(ids)==len(set(ids))
    for entry in entries:
        assert entry['site'] in ['folkedans','balladearkivet','felles']
        assert entry['items'] and (entry['sources'] or not entry['reconstructed'])
        for commit in entry['sources']:assert len(commit)==40
    page='''<!doctype html>
<html lang="nn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Endringslogg – Folkedans.net og Balladearkivet</title>
<link rel="stylesheet" href="/stilar/hovud.css"><link rel="stylesheet" href="/stilar/endringslogg.css?v=20261207">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,450;9..144,650&display=swap" rel="stylesheet">
</head><body><div id="topp-include"></div><main class="omslag" id="hovudinnhald"><article class="kort endringslogg-side"><h1>Endringslogg</h1><p>Kva er nytt på Folkedans.net og i Balladearkivet?</p>'''+render(entries)+'''</article></main><div id="kolofon-include"></div><script src="/skript/inkluder.js" defer></script><script src="/skript/endringslogg.js?v=20261207" defer></script></body></html>
'''
    target=ROOT/'endringslogg/index.html';target.parent.mkdir(exist_ok=True);target.write_text(page)
    print(f'Bygde endringslogg med {len(entries)} oppføringar.')

if __name__=='__main__':main()
