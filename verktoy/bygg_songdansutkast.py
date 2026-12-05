#!/usr/bin/env python3
"""Bygg berre lokale songdansutkast. Rører ikkje publiserte filer eller databasen.

Køyr: /private/tmp/folkedans-bok-venv/bin/python verktoy/bygg_songdansutkast.py
Prøvelytt: python3 -m http.server 8766 --directory /private/tmp/songdansar-rest-vising
"""
import importlib.util
import json
from pathlib import Path
import shutil
import hashlib
from html import escape
from fractions import Fraction
import xml.etree.ElementTree as ET
import re
from PIL import Image
from bygg_melodiar import musicxml, timeline, midi

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT/'notar/utkast/resten-songdansar'
PREVIEW = Path('/private/tmp/songdansar-rest-vising')
SOURCES = Path('/private/tmp/folkedans-forste-sju')

def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')

def build():
    spec = importlib.util.spec_from_file_location('songdansutkast', DRAFT/'avskrifter.py')
    source = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(source)
    tracks = source.tracks
    existing = json.loads((ROOT/'notar/songdansar.json').read_text())
    assert not set(t['id'] for t in tracks) & set(t['id'] for t in existing['tracks'])
    assert len({t['id'] for t in tracks}) == len(tracks)
    for folder in ['musicxml','tidslinjer','originalnotar','kjelder']:
        (DRAFT/folder).mkdir(exist_ok=True)
    manifest, groups = [], {}
    for track in tracks:
        id = track['id']
        for position in track.get('optional_inner_notes',[]):
            track.setdefault('directions',[]).append(dict(at=position,text='Valfri opptakt'))
        # Enforce the note/lyric relationship before exporting, without adding rests.
        assert len(track['lyrics']) == len(track['measures']), id
        for notes, words in zip(track['measures'], track['lyrics']):
            assert len(notes) == len(words), id
        written_track={**track,'play_order':list(range(len(track['measures'])))} if track.get('volta_repeat') else track
        value = musicxml(written_track)
        # Bevar boklinjene også når fila vert opna utanfor nettspelaren.
        score=ET.fromstring(value)
        offset=1 if track.get('optional_pickup') else 0
        if track.get('uncertainties'):
            direction=ET.Element('direction',placement='above')
            dtype=ET.SubElement(direction,'direction-type')
            ET.SubElement(dtype,'words').text='UAVKLART ARBEIDSUTKAST: '+' '.join(track['uncertainties'])
            score.find('./part/measure').insert(1,direction)
        # Time-modification gjev rett tid, men eit eksplisitt tupletmerke
        # trengst for at tretalet også skal teiknast i notesystemet.
        for measure in score.findall('./part/measure'):
            notes=measure.findall('note')
            index=0
            while index < len(notes):
                if notes[index].find('time-modification') is None:
                    index+=1
                    continue
                triplet=notes[index:index+3]
                assert len(triplet)==3 and all(n.find('time-modification') is not None for n in triplet), id
                for note,kind in [(triplet[0],'start'),(triplet[-1],'stop')]:
                    notation=note.find('notations')
                    if notation is None:
                        notation=ET.Element('notations')
                        lyric=note.find('lyric')
                        note.insert(list(note).index(lyric) if lyric is not None else len(note),notation)
                    ET.SubElement(notation,'tuplet',type=kind,number='1',**({'bracket':'yes','show-number':'actual'} if kind=='start' else {}))
                index+=3
        if track.get('volta_repeat'):
            repeat=track['volta_repeat']
            bars=score.findall('./part/measure')
            bar=ET.SubElement(bars[repeat['start']-1+offset],'barline',location='left')
            ET.SubElement(bar,'repeat',direction='forward')
            for number,position in [(1,repeat['first']),(2,repeat['second'])]:
                bar=ET.SubElement(bars[position-1+offset],'barline',location='left')
                ET.SubElement(bar,'ending',number=str(number),type='start')
                bar=ET.SubElement(bars[position-1+offset],'barline',location='right')
                ET.SubElement(bar,'ending',number=str(number),type='stop')
                if number==1:ET.SubElement(bar,'repeat',direction='backward',times='2')
        for grace in reversed(track.get('grace_notes',[])):
            bar,index=grace['before']
            measure=score.findall('./part/measure')[bar+offset]
            anchor=measure.findall('note')[index]
            note=ET.Element('note')
            ET.SubElement(note,'grace',slash='yes')
            pitch=ET.SubElement(note,'pitch')
            step,alter,octave=re.fullmatch(r'([A-G])([b#]?)([0-8])',grace['pitch']).groups()
            ET.SubElement(pitch,'step').text=step
            if alter:ET.SubElement(pitch,'alter').text=str({'b':-1,'#':1}[alter])
            ET.SubElement(pitch,'octave').text=octave
            ET.SubElement(note,'type').text=grace.get('type','eighth')
            measure.insert(list(measure).index(anchor),note)
        if offset:
            direction=ET.Element('direction',placement='above')
            dtype=ET.SubElement(direction,'direction-type')
            ET.SubElement(dtype,'words').text='Valfri opptakt'
            score.find('./part/measure').insert(1,direction)
        for start in track.get('book_system_starts',[]):
            measure=score.findall('./part/measure')[start-1+offset]
            measure.insert(0,ET.Element('print',{'new-system':'yes'}))
        ET.indent(score)
        value='<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(score,encoding='unicode')+'\n'
        (DRAFT/'musicxml'/f'{id}.musicxml').write_text(value)
        performance = timeline({**track,'uncertainties':[]}) if not track.get('uncertainties') else None
        if performance is not None:
            # Same eksplisitte avspelingsregel som den eksisterande XML-spelaren:
            # forsiring låner litt tid frå hovudtonen, utan å forlengje takta.
            grace_groups={}
            for grace in track.get('grace_notes',[]):
                bar,note=grace['before']
                start=sum(n[1] for row in track['measures'][:bar] for n in row)+sum(n[1] for n in track['measures'][bar][:note])+sum(n[1] for n in track.get('optional_pickup',[]))
                grace_groups.setdefault((start,bar),[]).append(grace)
            for (start,bar),graces in grace_groups.items():
                index=next(i for i,e in enumerate(performance['events']) if abs(e['start']-start)<1e-7)
                main=performance['events'][index]
                borrowed=min(.125,main['duration']/4)
                main['start']+=borrowed
                main['duration']-=borrowed
                performance['events'][index:index]=[dict(start=start+i*borrowed/len(graces),duration=borrowed/len(graces),midi=midi(g['pitch']),measure=bar+1) for i,g in enumerate(graces)]
            write_json(DRAFT/'tidslinjer'/f'{id}.json', performance)
        else:
            (DRAFT/'tidslinjer'/f'{id}.json').unlink(missing_ok=True)
        page = track['source_pages'][0]
        full = DRAFT/'kjelder'/f'{page}.jpg'
        if not full.exists():
            full = SOURCES/f'{page}.jpg'
        if not full.exists():
            raise FileNotFoundError(f'Manglar kjeldebiletet {full}')
        if full.parent != DRAFT/'kjelder':
            shutil.copyfile(full, DRAFT/'kjelder'/f'{page}.jpg')
        for scanning_page in track.get('scanning_pages',[]):
            scanning_source=SOURCES/f'{scanning_page}.jpg'
            if scanning_source.exists():
                shutil.copyfile(scanning_source,DRAFT/'kjelder'/f'{scanning_page}.jpg')
        with Image.open(full) as image:
            crop = track['source_crop']
            if not (0 <= crop[0] < crop[2] <= image.width and 0 <= crop[1] < crop[3] <= image.height):
                raise ValueError(f'Ugyldig utsnitt: {id}')
            image.crop(crop).save(DRAFT/'originalnotar'/f'{id}.jpg',quality=95)
            manifest.append(dict(id=id, printed_page=page, image_sequence=page,
                nb_viewer_page=None,
                source=f'https://www.nb.no/services/image/resolver/URN:NBN:no-nb_digibok_2007080604038_{page:04d}/full/2200,/0/native.jpg',
                source_sha256=hashlib.sha256(full.read_bytes()).hexdigest(),size=list(image.size),crop=crop))
        for path in track['score_images']:
            name=Path(path).name
            if not (DRAFT/path).exists():
                previous=DRAFT.parent/'neste-songar'/name
                if previous.exists():shutil.copyfile(previous,DRAFT/path)
        for extra in track.get('extra_crops',[]):
            source_page=extra['page']
            full_extra=DRAFT/'kjelder'/f'{source_page}.jpg'
            if not full_extra.exists():shutil.copyfile(SOURCES/f'{source_page}.jpg',full_extra)
            name=f'originalnotar/{id}-{source_page}.jpg'
            with Image.open(full_extra) as image:
                image.crop(extra['crop']).save(DRAFT/name,quality=95)
            track['score_images'].append(name)
            if source_page not in track['source_pages']:track['source_pages'].append(source_page)
            manifest[-1].setdefault('additional_pages',[]).append(dict(printed_page=source_page,image_sequence=source_page,
                nb_viewer_page=None,
                source=f'https://www.nb.no/services/image/resolver/URN:NBN:no-nb_digibok_2007080604038_{source_page:04d}/full/2200,/0/native.jpg',
                crop=extra['crop'],source_sha256=hashlib.sha256(full_extra.read_bytes()).hexdigest()))
        if track.get('uncertainties'):
            continue
        group_id=track['group_id']
        group=groups.setdefault(group_id,dict(id=group_id,title=track['title'],preview=True,tracks=[]))
        group['tracks'].append(dict(id=id,variant=track.get('variant',''),tempo=track['tempo'],
            beat_unit=track['beat_unit'],preview_xml=value,musicxml=f'musicxml/{id}.musicxml',
            source_url=manifest[-1]['source'],score_images=track['score_images'],
            instrument='piano',optional_pickup_duration=sum(n[1] for n in track.get('optional_pickup',[])) or
                # Spelaren brukar feltet som kontrollport mot første takt.
                # Ved berre indre opptakter lèt lokalhjelparen den sungne
                # første takta stå urørt og dempar berre registrerte tonar.
                # Ein svært liten margin hindrar at avrunding av triolar
                # tel første tone i neste takt som del av den første.
                (sum(n[1] for n in track['measures'][0])-1e-8 if track.get('optional_inner_notes') else 0),
            # Den lokale visinga bevarer XML med print/new-system ovanfor.
            # Ikkje legg normaliserte taktnummer inn som ekstra linjebrot.
            book_system_starts=[],generation=track['generation'],
            comment=f"Lokalt utkast. Trykt side {page}. Tempoet er eit avspelingsforslag. "+track.get('notes','')))
    write_json(DRAFT/'songdansar.json',dict(book=existing['book'],tracks=tracks))
    write_json(DRAFT/'boknotar.json',manifest)
    rows=json.loads((ROOT/'redaksjon/data/lister.json').read_text())['rows']
    songs=sorted([r['data'] for r in rows if r['category']=='songdans' and r['data'].get('Kjelde')=='NF:S'],key=lambda x:int(x['Sidetal']))
    done={t['table_page'] for t in tracks if not t.get('uncertainties')}
    unresolved={t['table_page'] for t in tracks if t.get('uncertainties')}
    ready_tracks=sum(not t.get('uncertainties') for t in tracks)
    public={g['table_page'] for g in existing['songs']}
    status=[dict(title=r['Namn'],page=int(r['Sidetal']),status='tidlegare publisert' if int(r['Sidetal']) in public else 'avskrive lokalt' if int(r['Sidetal']) in done else 'uavklart avskrift' if int(r['Sidetal']) in unresolved else 'ikkje avskrive',
                 scanning=next((t.get('scanning') for t in tracks if t['table_page']==int(r['Sidetal'])),None)) for r in songs]
    write_json(DRAFT/'status.json',dict(total_songs=len(songs),previous_songs=len(public),new_songs=len(done),new_tracks=ready_tracks,unresolved_tracks=len(tracks)-ready_tracks,songs=status))
    PREVIEW.mkdir(exist_ok=True)
    for directory in ['musicxml','originalnotar','kjelder']:
        target=PREVIEW/directory
        if not target.exists():target.symlink_to(DRAFT/directory,target_is_directory=True)
    for directory in ['skript','melodi']:(PREVIEW/directory).mkdir(exist_ok=True)
    for filename in ['notespelar.js','notar.js']:
        target=PREVIEW/'skript'/filename
        if not target.exists():target.symlink_to(ROOT/'skript'/filename)
    for folder,target_path in [('skript/vendor',ROOT/'skript/vendor'),('stilar',ROOT/'stilar'),('melodi/piano',ROOT/'melodi/piano'),('melodi/fele',ROOT/'melodi/fele')]:
        target=PREVIEW/folder
        if not target.exists():target.symlink_to(target_path,target_is_directory=True)
    def document(title,body,group=None):
        config=json.dumps(dict(root='/',groups=[group] if group else []),ensure_ascii=False).replace('</','<\\/')
        optionals=json.dumps({t['title']:dict(notes=t.get('optional_inner_notes',[]),initial=bool(t.get('optional_pickup'))) for t in tracks if t.get('optional_inner_notes')},ensure_ascii=False)
        return f'''<!doctype html><html lang="nn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} – lokale utkast</title>
<link rel="stylesheet" href="/stilar/hovud.css"><link rel="stylesheet" href="/stilar/notespelar.css"><main class="note-page"><p><a href="/">Lokale songdansutkast</a> · Ikkje publisert</p><h1>{escape(title)}</h1>{body}</main>
<script>window.danseMelodiar={config};window.danseMelodiar.root=new URL('/',location.href);window.songdansUtkastOptionals={optionals};</script><script src="/skript/notar.js"></script><script src="/provelytt.js"></script><script src="/skript/notespelar.js"></script></html>'''
    for group in groups.values():
        folder=PREVIEW/'melodi'/group['id'];folder.mkdir(exist_ok=True)
        (folder/'index.html').write_text(document(group['title'],f'<div class="note-player" data-note-song="{group["id"]}"></div>',group))
    ordered_groups=sorted(groups.values(),key=lambda g:min(t['table_page'] for t in tracks if t['group_id']==g['id']))
    links=''.join(f'<li><a href="/melodi/{g["id"]}/">{escape(g["title"])}</a> · {len(g["tracks"])} melodivariant(ar)</li>' for g in ordered_groups)
    unresolved_links=''.join(f'<li>{escape(t["title"])}: {escape(" ".join(t["uncertainties"]))} <a href="/musicxml/{t["id"]}.musicxml">MusicXML-utkast</a> · <a href="/{t["score_images"][0]}">Originalnotar</a></li>' for t in tracks if t.get('uncertainties'))
    shutil.copyfile(DRAFT/'provelytt.js',PREVIEW/'provelytt.js')
    (PREVIEW/'index.html').write_text(document('Norske folkedansar: songdansar',f'<p>{len(done)} nye songar, {ready_tracks} MusicXML-filer til prøvelytting. {len(tracks)-ready_tracks} uavklarte avskrifter er haldne utanfor spelaren. Visuelt avlesne utkast; ikkje musikalsk godkjende.</p><ul>{links}</ul><h2>Uavklarte kjeldestader</h2><ul class="unresolved">{unresolved_links}</ul>'))
    print(f'Lokalt: {len(done)} nye songar, {ready_tracks} MusicXML-filer til prøvelytting; {len(tracks)-ready_tracks} uavklart. Prøvelytting: {PREVIEW}')

if __name__=='__main__':build()
