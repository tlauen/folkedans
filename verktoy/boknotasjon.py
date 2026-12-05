"""Bevar boknotasjonen i dei kontrollerte songdansavskriftene."""
import re
import xml.etree.ElementTree as ET

def format_book_score(track,value):
    id=track['id']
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
    return value

def grace_performance(track,performance,midi):
    groups={}
    for grace in track.get('grace_notes',[]):
        bar,note=grace['before']
        start=sum(n[1] for row in track['measures'][:bar] for n in row)+sum(n[1] for n in track['measures'][bar][:note])+sum(n[1] for n in track.get('optional_pickup',[]))
        groups.setdefault((start,bar),[]).append(grace)
    for (start,bar),graces in groups.items():
        index=next(i for i,e in enumerate(performance['events']) if abs(e['start']-start)<1e-7)
        main=performance['events'][index]
        borrowed=min(.125,main['duration']/4)
        main['start']+=borrowed
        main['duration']-=borrowed
        performance['events'][index:index]=[dict(start=start+i*borrowed/len(graces),duration=borrowed/len(graces),midi=midi(g['pitch']),measure=bar+1) for i,g in enumerate(graces)]
    return performance
