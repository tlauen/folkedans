"""Lag offentleg startgrunnlag frå dei eksisterande registera; les ikkje kjeldemappa."""
from pathlib import Path
import sys,json,hashlib
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'verktoy'))
from geografi import classify
from personregister import collector_name,label,source_group
rows=json.loads((root/'ballade/sok-oppskrifter.json').read_text())
places={(r['name'],p['name'].casefold()):p for r in json.loads((root/'ballade/geografi/oversyn.json').read_text())['regions'] for p in r['places']}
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
