#!/usr/bin/env python3
"""Kjeldeavskrift av Fandango, NF:T (1991), side 205. Etterkøyr normalisering med MusicXML-lesaren ved ny import."""
import json,hashlib,xml.etree.ElementTree as E
from pathlib import Path
# Visuell avskrift av trykt side 205; notesida inneheld to tempoavsnitt.
q=lambda p,d:(p,d)
g=lambda *p:[(x,0) for x in p]
first=[
 [q('A3',1/6),q('B3',1/6),q('C#4',1/6)],
 [q('D4',.5),q('D4',.25),q('E4',.25),q('F4',.5),q('D4',.5)],
 [q('A4',.5),q('F4',.5),q('D5',.5),q('A4',.5)],
 g('A4','C#5')+[q('E5',.5),q(None,.5)]+g('A4','C#5')+[q('E5',.5),q('E5',.25),q('D5',.25)],
 [q('D5',.25),q('C#5',.25),q('E5',.25),q('C#5',.25),q('A4',.5),q('A5',.5)],
 [q('A5',.25),q('Bb5',.25),q('A5',.25),q('Bb5',.25),q('A5',.5),q('G5',.5)],
 [q('F5',.25),q('G5',.25),q('F5',.25),q('E5',.25),q('D5',1)],
 g('A4','C#5')+[q('E5',.5),q('A4',.5)]+g('A4','C#5')+[q('E5',.5),q('E5',.25),q('D5',.25)],
 [q('D5',.25),q('C#5',.25),q('E5',.25),q('C#5',.25),q('D5',.5),q('A3',1/6),q('B3',1/6),q('C#4',1/6)],
 [q('D5',.25),q('C#5',.25),q('E5',.25),q('C#5',.25),q('D5',.5),q('D5',.5)],
 [q('Bb5',.5),q('C5',.25),q('D5',.25),q('C5',.5),q('Bb5',.5)],
 [q('A5',.5),q('C5',.25),q('D5',.25),q('C5',.5),q('A5',.5)],
 [q('G5',.25),q('F#5',.25),q('G5',.25),q('F5',.25),q('G5',.5),q('C6',.5)],
 [q('G5',.25),q('C6',.25),q('G5',.25),q('E5',.25),q('C5',.5),q('C5',.5)],
 [q('Bb5',.25),q('A5',.25),q('G5',.25),q('F5',.25),q('E5',.25),q('F5',.25),q('G5',.25),q('E5',.25)],
 [q('A5',.25),q('G5',.25),q('F5',.25),q('E5',.25),q('F5',.25),q('C5',.25),q('A4',.25),q('C5',.25)],
 [q('Bb4',.25),q('C5',.25),q('E5',.25),q('G5',.25),q('Bb5',.25),q('A5',.25),q('G5',.25),q('F5',.25)],
 [q('E5',.25),q('F5',.25),q('G5',.25),q('E5',.25),q('F5',.5),q('C5',.5)],
 [q('E5',.25),q('F5',.25),q('G5',.25),q('E5',.25),q('F5',.5),q(None,.5)],
]
vals=[g('G5')+[q('F5',1),q('E5',1),q('F5',1)],g('G5')+[q('F5',1),q('E5',1),q('F5',1)],[q('D6',3)],[q('C6',2),q('A5',1)],[q('C6',1),q('Bb5',1),q('G5',.5),q('E5',.5)],[q('C5',1),q('D5',1),q('E5',1)],[q('F5',1),q('C5',1),q('A5',1)],[q('F5',2),q(None,1)]]
def xml(data,beats,isvals=False):
 root=E.Element('score-partwise',version='4.0');work=E.SubElement(root,'work');E.SubElement(work,'work-title').text='Fandango frå Austlandet'+(' – vals' if isvals else ' – bytomfotsteg og gåsteg')
 parts=E.SubElement(root,'part-list');part=E.SubElement(parts,'score-part',id='P1');E.SubElement(part,'part-name').text='Fele';p=E.SubElement(root,'part',id='P1')
 for i,notes in enumerate(data):
  m=E.SubElement(p,'measure',number=str(i+(17 if isvals else 0)),implicit='yes' if not isvals and i==0 else 'no')
  if i==0:
   a=E.SubElement(m,'attributes');E.SubElement(a,'divisions').text='192';key=E.SubElement(a,'key');E.SubElement(key,'fifths').text='-1';t=E.SubElement(a,'time');E.SubElement(t,'beats').text=str(beats);E.SubElement(t,'beat-type').text='4';c=E.SubElement(a,'clef');E.SubElement(c,'sign').text='G';E.SubElement(c,'line').text='2'
  endings={} if isvals else {8:'1',9:'2',17:'1',18:'2'}
  if i in endings:E.SubElement(E.SubElement(m,'barline',location='left'),'ending',number=endings[i],type='start')
  if (isvals and i==0) or (not isvals and i in [1,10]):E.SubElement(E.SubElement(m,'barline',location='left'),'repeat',direction='forward')
  pairs = ({0:[(0,2)],1:[(0,2)],4:[(0,1)],5:[(0,1)],6:[(0,1)]} if isvals else {1:[(1,3)],2:[(1,2)],3:[(0,2),(4,6),(7,8)],4:[(0,1)],5:[(0,1)],6:[(0,1)],7:[(0,2),(4,6),(7,8)],8:[(0,1)],10:[(1,2)],11:[(1,2)],12:[(0,1)],13:[(0,1)],14:[(0,1),(4,5)],15:[(0,1),(4,5)],16:[(0,1),(4,5)]}).get(i,[])
  for ni,(pitch,d) in enumerate(notes):
   n=E.SubElement(m,'note')
   if d==0:E.SubElement(n,'grace',slash='yes')
   if pitch is None:E.SubElement(n,'rest')
   else:
    pi=E.SubElement(n,'pitch');E.SubElement(pi,'step').text=pitch[0];E.SubElement(pi,'alter').text=str(1 if '#' in pitch else -1 if 'b' in pitch else 0);E.SubElement(pi,'octave').text=pitch[-1]
   if d:E.SubElement(n,'duration').text=str(round(d*192))
   E.SubElement(n,'type').text={0:'16th',1/6:'16th',.25:'16th',.5:'eighth',1:'quarter',2:'half',3:'half'}[d]
   if d==3:E.SubElement(n,'dot')
   for number,(start,end) in enumerate(pairs,1):
    if ni in (start,end):E.SubElement(E.SubElement(n,'notations'),'slur',type='start' if ni==start else 'stop',number=str(number))
   if d==1/6:
    t=E.SubElement(n,'time-modification');E.SubElement(t,'actual-notes').text='3';E.SubElement(t,'normal-notes').text='2'
  if i in endings:E.SubElement(E.SubElement(m,'barline',location='right'),'ending',number=endings[i],type='stop')
  if (isvals and i==7) or (not isvals and i in [8,17]):E.SubElement(E.SubElement(m,'barline',location='right'),'repeat',direction='backward')
 return '<?xml version="1.0" encoding="UTF-8"?>'+E.tostring(root,encoding='unicode')
# One tune, with a change of metre on the final printed system.
root=E.fromstring(xml(first,2));part=root.find('part')
for i,m in enumerate(list(part)):
 if i in [5,10,15]: E.SubElement(m,'print',{'new-system':'yes'})
for i,m in enumerate(E.fromstring(xml(vals,3,True)).find('part')):
 m.set('number',str(19+i))
 if i==0:
  E.SubElement(m,'print',{'new-system':'yes'})
  E.SubElement(E.SubElement(m,'direction'),'sound',tempo='168')
 part.append(m)
root.find('work/work-title').text='Fandango frå Austlandet'
value='<?xml version="1.0" encoding="UTF-8"?>'+E.tostring(root,encoding='unicode')
id='fandango-austlandet'
out=[dict(id=id,title='Fandango frå Austlandet',variant='',group_id='fandango-fra-austlandet',tempo=100,beat_unit=1,instrument='violin',source_label='Norske folkedansar: turdansar (1991), side 205',source_url='https://www.nb.no/items/116deb337aa5355ce5d1928fe6f0f976?page=205',contributor='',generation={'date':'2026-12-04','agent':'Codex'},xml=value,revision='',content_hash='',score_images=['melodi/notar/fandango-austlandet.jpg'],reason='Samla melodi med taktartsskifte frå 2/4 til 3/4 og dei fem notelinjene frå boka. Klar til musikalsk prøvelytting.')]
Path('redaksjon/data/turdans-pilot.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')


# Use the same canonical form and content hash as uploads and the renderer.
import subprocess
subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',r"""
import {readMusicXml} from './redaksjon/lib/musicxml.ts';import fs from 'node:fs';import {createHash}from'node:crypto';
const file='redaksjon/data/turdans-pilot.json',tracks=JSON.parse(fs.readFileSync(file));
for(const t of tracks){t.xml=readMusicXml(t.xml,t.tempo,t.beat_unit).xml;t.content_hash=createHash('sha256').update(t.xml).digest('hex');t.revision='base-'+t.content_hash;}
fs.writeFileSync(file,JSON.stringify(tracks,null,2)+'\n');
"""],check=True)
