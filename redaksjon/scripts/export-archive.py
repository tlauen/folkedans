"""Lag offentleg startgrunnlag frå dei eksisterande registera; les ikkje kjeldemappa."""
from pathlib import Path
import sys,json,hashlib
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'verktoy'))
from geografi import classify,collect
from personregister import collector_name,label,source_group
rows=json.loads((root/'ballade/sok-oppskrifter.json').read_text())
places={(r['region'],r['local'].casefold()):{'name':r['local'],'url':r['geo_url']} for r in collect(root,editorial=False)}
entities={};records=[];links=[]
for row in rows:
 rid=row['tsb']+':'+row['bin']
 records.append({k:row.get(k,'') for k in ['title','url','bin','tsb','date','reference','raw','collector','singer']}|{'id':rid})
 region,local=classify(row['raw']);geo=places.get((region,local.casefold()),{})
 for role,kind,name,raw,details,path in [
  ('collector','person',collector_name(row['collector']),row['collector'],{'roller':'Oppskrivar / innsamlar'},''),
  ('singer','person',label(row['singer']),row['singer'],{'roller':'Songar / tradisjonsberar'},''),
  ('source','source',label(row['reference']),row['reference'],{'merknad':'Opphavleg registergruppe: '+source_group(row['reference'])},''),
  ('place','place',geo.get('name',local),row['raw'],{'historiskOmrade':region},geo.get('url',''))]:
  key=role+'|'+(path or name.casefold());eid=hashlib.sha256(key.encode()).hexdigest()[:24]
  if eid not in entities:entities[eid]={'id':eid,'kind':kind,'label':name,'aliases':[],'details':details,'version':1,'public_path':path,'active':True,'merged_into':None}
  if raw and raw not in entities[eid]['aliases']:entities[eid]['aliases'].append(raw)
  links.append({'record_id':rid,'role':role,'entity_id':eid,'raw':raw})
out={'version':1,'records':records,'entities':list(entities.values()),'links':links}
target=Path(__file__).resolve().parents[1]/'data/arkiv.json';target.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(records),'oppskrifter;',len(entities),'oppføringar;',len(links),'koplingar')

record_urls={row['id']:row['url'] for row in records}
identity={}
for link in links:identity.setdefault(record_urls[link['record_id']],{})[link['role']]=link['entity_id']
(root/'verktoy/register_identitet.json').write_text(json.dumps({'version':1,'records':identity},ensure_ascii=False,separators=(',',':'))+'\n')

# Lydkatalogen refererer til balladesider, aldri til nye tekstoppskrifter.
import re
ballads=json.loads((root/'ballade/sok-titlar.json').read_text())
for ballad in ballads:
 match=re.search(r'([a-f])\s*(\d+)',ballad['tsb'],re.I)
 ballad['tsb']=match[1].upper()+match[2].zfill(3)
ballads.append({'title':'Signelita','tsb':'D294','url':'/ballade/signelita/','audio_only':True})
(root/'redaksjon/data/lydballadar.json').write_text(json.dumps(ballads,ensure_ascii=False,indent=2)+'\n')
