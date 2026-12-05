#!/usr/bin/env python3
"""Bygg lokal heilesongavspeling frå manuelt avlesen skandering.

Køyr bygg_songdansutkast.py først. Dette skriv berre til utkastmappa og den
lokale førehandsvisinga. Ein skanderingstone får ikkje krysse ulike
referansetonar utan ei uttrykkeleg, kjeldegrunngjeven overstyring.
"""
from fractions import Fraction as F
from pathlib import Path
import importlib.util
import json
import sys
import hashlib
from html import escape

ROOT=Path(__file__).resolve().parents[1]
DRAFT=ROOT/'notar/utkast/resten-songdansar'
PREVIEW=Path('/private/tmp/songdansar-rest-vising')
sys.path.insert(0,str(ROOT/'verktoy'))
from bygg_melodiar import timeline, midi

from songdansskandering import compile_song,reference,first_tokens,fraction,tokens,VALUES,SIGNS

def build():
    bases={t['id']:t for t in json.loads((DRAFT/'songdansar.json').read_text())['tracks']}
    spec=importlib.util.spec_from_file_location('scan_sources',DRAFT/'skandering/avskrifter.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    output=[]
    compiled=[]
    for source in module.songs:
        base=bases[source['track_id']]
        if base.get('uncertainties'):raise ValueError(f"Uavklart grunnmelodi: {base['id']}")
        compiled.append((source,base,compile_song(source,base)))
    for source,base,karaoke in compiled:
        xml=(DRAFT/'musicxml'/f'{base["id"]}.musicxml').read_text()
        track=dict(id=base['id'],variant=base.get('variant',''),tempo=base['tempo'],beat_unit=base['beat_unit'],preview_xml=xml,musicxml=f'musicxml/{base["id"]}.musicxml',score_images=base['score_images'],book_system_starts=[],optional_pickup_duration=sum(n[1] for n in base.get('optional_pickup',[])) or (sum(n[1] for n in base['measures'][0])-1e-8 if base.get('optional_inner_notes') else 0),generation=base['generation'],comment='Lokalt skanderingsutkast. Tempoet er eit forslag til avspeling.')
        group=dict(id=source['id'],title=base['title'],preview=True,tracks=[track],karaoke=karaoke,source_description='Norske folkedansar: songdansar (1985). Manuelt avlesen skandering; sjå kjeldebileta ved versa.')
        route=f'/melodi/{base["group_id"]}/heile-songen/' + (source['route']+'/' if source.get('route') else '')
        folder=PREVIEW/route.lstrip('/');folder.mkdir(parents=True,exist_ok=True)
        (folder/'vers.json').write_text(json.dumps(group,ensure_ascii=False,indent=2)+'\n')
        (DRAFT/'skandering'/f'{source["id"]}.json').write_text(json.dumps(dict(source=source,karaoke=karaoke),ensure_ascii=False,indent=2)+'\n')
        title=escape(base['title'])
        (folder/'index.html').write_text(f'''<!doctype html><html lang="nn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} – lokal skandering</title><link rel="stylesheet" href="/stilar/hovud.css"><link rel="stylesheet" href="/stilar/notespelar.css"><link rel="stylesheet" href="/stilar/skandering.css"><style>.scan-report{{display:none}}</style><body class="scan-song-page"><main class="note-page"><p><a href="/">Lokale songdansutkast</a> · <a href="../">Førsteversmelodi</a> · Ikkje publisert</p><h1>{title}</h1><p>Heile songen med manuelt avlesen skandering. Teknisk arbeidsutkast; ikkje menneskeleg musikalsk godkjenning.</p><div id="scan-player" class="note-player"></div><p id="scan-status" role="status">Hentar songen …</p><section id="scan-lyrics"><h2>Vers med skandering</h2><ol id="scan-verses"></ol></section></main><script>window.danseMelodiar={{root:new URL('/',location.href),groups:[]}};</script><script src="/skript/notar.js"></script><script src="/provelytt.js"></script><script src="/skript/notespelar.js"></script><script src="/skandering-lokal.js"></script></body></html>''')
        pending=[dict(number=v['number'],reason=v['uncertainty'],page=v['page']) for v in source['verses'] if v.get('uncertainty')]
        notices=''.join(f'<li>Vers {v["number"]}: {escape(v["reason"])} <a href="/kjelder/{v["page"]}.jpg">Original side {v["page"]}</a></li>' for v in pending)
        if notices:
            html=(folder/'index.html').read_text().replace('<div id="scan-player"',f'<aside><h2>Ikkje med i avspelinga</h2><p>Spelaren hoppar over desse uavklarte versa:</p><ul>{notices}</ul></aside><div id="scan-player"')
            (folder/'index.html').write_text(html)
        html=(folder/'index.html').read_text().replace('href="../"',f'href="/melodi/{base["group_id"]}/"').replace('<h1>'+title+'</h1>','<h1>'+title+'</h1><p>'+escape(base.get('variant',''))+'</p>')
        review_notes=([source['pitch_review']] if source.get('pitch_review') else [])
        for verse in source['verses']:
            if verse.get('pitch_review'):review_notes.append(f'Vers {verse["number"]}: {verse["pitch_review"]}')
            review_notes.extend(f'Vers {verse["number"]}: {extension["reason"]}' for extension in verse.get('extensions',[]))
        if review_notes:
            review='<details><summary>Avskriftsmerknader til jamføring</summary><ul>'+''.join(f'<li>{escape(note)}</li>' for note in review_notes)+'</ul></details>'
            html=html.replace('<div id="scan-player"',review+'<div id="scan-player"')
        (folder/'index.html').write_text(html)
        output.append(dict(id=source['id'],title=base['title'],variant=base.get('variant',''),verses=len(karaoke['verses']),expected_verses=len(source['verses']),verse_numbers=[v['number'] for v in karaoke['verses']],pending=pending,url=route,duration=karaoke['duration']))
    script=(ROOT/'skript/skandering.js').read_text()
    script=script.replace('    try {\n      const settingsResponse', '    if (!data.preview) try {\n      const settingsResponse',1)
    script=script.replace('const silentPickup = firstVerse.events[0].midi === null;', 'const silentPickup = host.querySelector(\'[data-note="pickup"]\').value === "silence";')
    script=script.replace('`Vers ${currentVerse + 1} av ${verses.length}`','`Vers ${verse.number} av ${verses.at(-1).number}`')
    script=script.replace('    function verseAt(beat) {','''    function scoreBeat(verse, beat) {
      let mapped = beat;
      for (const extension of verse.score_extensions || []) {
        if (beat >= extension.end + extension.extra) mapped -= extension.extra;
        else if (beat >= extension.end) mapped = extension.end - 1e-4;
      }
      return mapped;
    }
    function verseAt(beat) {''')
    script=script.replace('parsed[0].duration : beat - verse.start;', 'parsed[0].duration : scoreBeat(verse, beat - verse.start);')
    (PREVIEW/'skandering-lokal.js').write_text(script)
    # Førstevershjelparen treng den same eksplisitte opptaktskonfigurasjonen.
    helper=(DRAFT/'provelytt.js').read_text()
    config={t['title']:dict(notes=t.get('optional_inner_notes',[]),initial=bool(t.get('optional_pickup'))) for t in bases.values() if t.get('optional_inner_notes')}
    (PREVIEW/'provelytt.js').write_text('window.songdansUtkastOptionals=window.songdansUtkastOptionals||'+json.dumps(config,ensure_ascii=False)+';\n'+helper)
    links=''.join(f'<li><a href="{v["url"]}">{escape(v["title"])} {escape(v["variant"])}</a> · {v["verses"]} av {v["expected_verses"]} vers</li>' for v in output)
    blocked=getattr(module,'blocked_songs',[])
    missing=''.join(f'<li><strong>{escape(v["title"])}</strong>: {escape(v["reason"])}</li>' for v in blocked)
    (PREVIEW/'skandering.html').write_text(f'<!doctype html><html lang="nn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/stilar/hovud.css"><title>Lokal skandering</title><main class="note-page"><p><a href="/">Alle songdansutkast</a></p><h1>Lokal skandering – ikkje publisert</h1><p>Manuelt avlesne arbeidsutkast. Tempo og særskilde haldetonar må prøvelyttast før publisering.</p><ul>{links}</ul><h2>Ventar på avklaring</h2><ul>{missing}</ul></main>')
    (DRAFT/'skandering/uavklart.json').write_text(json.dumps(blocked,ensure_ascii=False,indent=2)+'\n')
    pages=sorted({v['page'] for source in module.songs for v in source['verses']}|{p for row in blocked for p in row['pages']})
    manifest=[dict(page=p,file=f'kjelder/{p}.jpg',sha256=hashlib.sha256((DRAFT/f'kjelder/{p}.jpg').read_bytes()).hexdigest(),url=f'https://www.nb.no/services/image/resolver/URN:NBN:no-nb_digibok_2007080604038_{p:04d}/full/2200,/0/native.jpg') for p in pages]
    (DRAFT/'skandering/kjelder.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    index=PREVIEW/'index.html'
    if index.exists() and 'href="/skandering.html"' not in index.read_text():index.write_text(index.read_text().replace('</h1>','</h1><p><a href="/skandering.html">Opne skanderingsspelarane</a></p>',1))
    (DRAFT/'skandering/status.json').write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
    print(f'{len(output)} lokale skanderingsspelarar, {sum(v["verses"] for v in output)} vers')

if __name__=='__main__':build()
