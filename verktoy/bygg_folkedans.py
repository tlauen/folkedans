#!/usr/bin/env python3
"""Bygg offentlege lister og nye notesider frå godkjent, versjonert uttrekk."""
import csv
import io
import json
import re
from pathlib import Path
from html import escape
from bygg_melodiar import document
ROOT=Path(__file__).resolve().parents[1]

def build(root=ROOT):
    source_scores={t['id']:t.get('score_images',[]) for t in json.loads((root/'redaksjon/data/turdans-pilot.json').read_text())}
    book_tracks={t['id']:t for name in ['turdansar.json','dansevisur.json'] for t in json.loads((root/'redaksjon/data'/name).read_text())['tracks']}
    source_scores.update({key:t['score_images'] for key,t in book_tracks.items()})
    snapshot=json.loads((root/'redaksjon/data/publisert-folkedans.json').read_text())
    out=root/'skript/kjelder/lister';out.mkdir(parents=True,exist_ok=True)
    for category in ['songdans','turdans','songleik','bygdedans','runddans','dans1900']:
        entries=[r for r in snapshot['rows'] if r['category']==category]
        fields=['ID','Namn','Kategori','Underkategori','Tradisjonsområde','Kjelde','Sidetal','Rettleiing','Lydopptak','Film','Brigde','Vers']
        stream=io.StringIO(newline='');writer=csv.DictWriter(stream,fieldnames=fields,lineterminator='\n');writer.writeheader()
        for r in entries:
            writer.writerow({k:(r['id'] if k=='ID' else r['data'].get(k,'')) for k in fields})
        (out/(category+'.csv')).write_text(stream.getvalue())
    path=root/'skript/kjelder/melodiar.js'
    catalog=[g for g in json.loads(path.read_text().split('=',1)[1].strip().rstrip(';')) if not g.get('aggregate')]
    # Keep static source imagery, pickups and scansion identities. Bind by row ID.
    for group in catalog:
        group['row_ids']=[]
    for link in snapshot['links']:
        group=next((g for g in catalog if g['id']==link['group_id']),None)
        if group and link['row_id'] not in group['row_ids']:group['row_ids'].append(link['row_id'])
    for track in snapshot['tracks']:
        if not re.fullmatch(r'[a-z0-9-]+',track['id']) or not re.fullmatch(r'[a-z0-9-]+',track['group_id']):raise ValueError('Ugyldig melodi-ID i uttrekk')
        existing=next((g for g in catalog if g['id']==track['group_id']),None)
        if existing:
            original=next((t for t in existing['tracks'] if t['id']==track['id']),None)
            if original:
                if original.get('content_hash') != track['content_hash']:
                    original['book_system_starts']=[]
                    original['generation']=track.get('generation')
                    original['contributor']=track.get('contributor','')
                original['instrument']=track.get('instrument','piano')
                original['tempo']=track['tempo'];original['beat_unit']=track['beat_unit']
                original['revision']=track['revision'];original['content_hash']=track['content_hash']
                (root/original['musicxml']).write_text(track['xml'])
                continue
        group=existing
        if not group:
            row=next((r for r in snapshot['rows'] if any(l['row_id']==r['id'] and l['group_id']==track['group_id'] for l in snapshot['links'])),None)
            group=dict(id=track['group_id'],custom=True,title=track['title'],source_code=row['data'].get('Kjelde','') if row else '',table_page=row['data'].get('Sidetal','') if row else '',source_title=track['source_label'],aliases=[track['title']],row_ids=[],tracks=[])
            catalog.append(group)
        for l in snapshot['links']:
            if l['group_id']==group['id'] and l['row_id'] not in group['row_ids']:group['row_ids'].append(l['row_id'])
        xml='melodi/data/'+track['id']+'.musicxml';(root/xml).write_text(track['xml'])
        group['tracks'].append(dict(id=track['id'],variant=track['variant'],tempo=track['tempo'],beat_unit=track['beat_unit'],instrument=track['instrument'],generation=track.get('generation'),contributor=track['contributor'],revision=track['revision'],content_hash=track['content_hash'],musicxml=xml,source_url=track['source_url'],comment=track['source_label'],score_images=track.get('score_images',source_scores.get(track['id'],[]))))
        if track['id'] in book_tracks:
            source=book_tracks[track['id']]
            group['source_code']=source['source_code']
            group['table_page']=source['table_page']
            group['tracks'][-1]['book_notation']=True
            group['tracks'][-1]['comment']=source['comment']
        directory=root/'melodi'/group['id'];directory.mkdir(exist_ok=True)
        content=f'<p><a href="/">Til danselistene</a></p><h1>{escape(group["title"])}</h1><div data-note-song="{escape(group["id"],quote=True)}" class="note-player"></div>'
        (directory/'index.html').write_text(document(group['title'],content,2))
    for row in snapshot['rows']:
        matches=[g for g in catalog if not g.get('aggregate') and row['id'] in g.get('row_ids',[])]
        if len(matches)<2:continue
        gid='rad-'+row['id']
        catalog.append(dict(id=gid,aggregate=True,source_title=row['data']['Namn']+' · '+row['data'].get('Kjelde','')+', side '+row['data'].get('Sidetal',''),title=row['data']['Namn'],row_ids=[row['id']],aliases=[],source_code=row['data'].get('Kjelde',''),table_page=row['data'].get('Sidetal',''),tracks=[t for g in matches for t in g['tracks']]))
        directory=root/'melodi'/gid;directory.mkdir(exist_ok=True)
        (directory/'index.html').write_text(document(row['data']['Namn'],f'<h1>{escape(row["data"]["Namn"])}</h1><div data-note-song="{gid}" class="note-player"></div>',2))
    # This second builder is idempotent as well as following bygg_melodiar.py.
    known={r['id'] for r in snapshot['rows']};
    for g in catalog:g['row_ids']=sorted(set(g.get('row_ids',[]))&known)
    path.write_text('// Generert av verktoy/bygg_melodiar.py og verktoy/bygg_folkedans.py.\nwindow.DANSEMELODIAR = '+json.dumps(catalog,ensure_ascii=False,indent=2)+';\n')
    from melodiliste import melody_listing
    listing = melody_listing(catalog)
    (root/'melodi/index.html').write_text(document('Melodiar og slåttar',listing,1))
    print('Bygde offentlege lister:',len(snapshot['rows']),'rader.')
if __name__=='__main__':build()
