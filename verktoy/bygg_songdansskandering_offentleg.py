"""Bygg godkjende heilesongspelarar frå dei avlesne songdansskanderingane."""
import hashlib
import importlib.util
import json
from pathlib import Path
from html import escape
from songdansskandering import compile_song
from bygg_melodiar import musicxml
from bygg_skandering import public_document
ROOT=Path(__file__).resolve().parents[1]

def build(root=ROOT):
    spec=importlib.util.spec_from_file_location('songdansskandering',root/'notar/skandering-songdansar.py')
    source=importlib.util.module_from_spec(spec);spec.loader.exec_module(source)
    catalog=json.loads((root/'notar/songdansar.json').read_text())
    song_ids={song['table_page']:song['id'] for song in catalog['songs']}
    bases={t['id']:{**t,'group_id':song_ids[t['table_page']]} for t in catalog['tracks']}
    registry_path=root/'redaksjon/data/skandering.json'
    registry=json.loads(registry_path.read_text())
    for item in source.songs:
        base=bases[item['track_id']]
        karaoke=compile_song(item,base)
        for verse in karaoke['verses']:verse['source_image']=f'/melodi/skandering/kjelder/songdansar-rest/{verse["printed_page"]}.jpg'
        route=f'melodi/{base["group_id"]}/heile-songen/'+(item['route']+'/' if item.get('route') else '')
        target=root/route;target.mkdir(parents=True,exist_ok=True)
        xml=musicxml(base);digest=hashlib.sha256(xml.encode()).hexdigest()
        track=dict(id=base['id'],variant=base.get('variant',''),tempo=base['tempo'],beat_unit=base['beat_unit'],generation=base['generation'],book_notation=True,optional_inner_notes=base.get('optional_inner_notes',[]),preview_xml=xml,revision='base-'+digest,content_hash=digest,feedback_base=dict(track_id=base['id'],revision='base-'+digest,content_hash=digest),musicxml=f'melodi/data/{base["id"]}.musicxml',score_images=base['score_images'],book_system_starts=[],optional_pickup_duration=sum(n[1] for n in base.get('optional_pickup',[])),source_url=f'https://www.nb.no/items/e9e39468a63b5e2ab61f1590c22353aa?page={base["source_pages"][0]}')
        revision='scansion-'+hashlib.sha256(json.dumps(dict(karaoke=karaoke,track=track['feedback_base']),ensure_ascii=False,sort_keys=True).encode()).hexdigest()
        entry=dict(song_id=base['group_id'],title=base['title'],revision=revision,tracks=[track['feedback_base']],verses=[dict(number=v['number'],start=v['start'],end=v['start']+v['duration'],track_id=base['id']) for v in karaoke['verses']])
        if not any(row['revision']==revision for row in registry):registry.append(entry)
        group=dict(id=base['group_id'],title=base['title'],preview=True,feedback=dict(song_id=base['group_id'],revision=revision),tracks=[track],karaoke=karaoke,source_description='Norske folkedansar: songdansar (1985). Manuelt avlesen skandering.')
        from skanderingsutsnitt import attach_source_crops
        attach_source_crops(root, group)
        (target/'vers.json').write_text(json.dumps(group,ensure_ascii=False,separators=(',',':'))+'\n')
        notes=([item['pitch_review']] if item.get('pitch_review') else [])
        for verse in item['verses']:
            if verse.get('pitch_review'):notes.append(f'Vers {verse["number"]}: '+verse['pitch_review'])
            notes.extend(f'Vers {verse["number"]}: '+e['reason'] for e in verse.get('extensions',[]))
        explanation=' '.join(notes)
        html=public_document(dict(id=base['group_id'],title=base['title'],melody_explanation=explanation,collapse_melody_explanation=len(explanation)>900))
        variants=[v for v in source.songs if bases[v['track_id']]['group_id']==base['group_id']]
        if len(variants)>1:
            links=[]
            for variant in variants:
                vbase=bases[variant['track_id']]
                href=f'/melodi/{base["group_id"]}/heile-songen/'+(variant['route']+'/' if variant.get('route') else '')
                links.append(f'<a href="{href}">{escape(vbase.get("variant",""))}</a>')
            html=html.replace('<div id="scan-player"','<p>Melodi / dansemåte: '+' · '.join(links)+'</p><div id="scan-player"')
        if item.get('route'):html=html.replace('../../../','../../../../')
        (target/'index.html').write_text(html)
    registry_path.write_text(json.dumps(registry,ensure_ascii=False,indent=2)+'\n')
    print(f'Bygde {len(source.songs)} skanderingsspelarar for {len({bases[s["track_id"]]["group_id"] for s in source.songs})} songar.')
if __name__=='__main__':build()
