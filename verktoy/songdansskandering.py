"""Kalibrer manuelt avlesne skanderingsrytmar mot grunnmelodien."""
from fractions import Fraction as F
from bygg_melodiar import timeline,midi

VALUES={'s':F(1,4),'e':F(1,2),'q':F(1),'de':F(3,4),'dq':F(3,2),
        'h':F(2),'he':F(5,2),'dh':F(3),'w':F(4),'wq':F(5),'u':F(1,3),'t':F(2,3),'du':F(3,2)}
SIGNS={'s':'.','e':'|','q':'-','de':'|.','dq':'|-','h':'--','he':'--|','dh':'---','w':'----','wq':'-----','u':'|','t':'-','du':'--'}

def fraction(value):return F(str(value)).limit_denominator(192)

def tokens(text):
    result=[]
    for entry in text.split():
        word,encoded=entry.rsplit(':',1)
        codes=encoded.split(',')
        if any(c not in VALUES for c in codes):raise ValueError(entry)
        result.append((None if word=='~' else word,codes))
    return result

def reference(base):
    song=timeline({**base,'uncertainties':[]})
    events=[{**e,'start':fraction(e['start']),'duration':fraction(e['duration'])} for e in song['events']]
    # Forsiringa og hovudnoten høyrer til same staving. Merk berre dei
    # uttrykkeleg registrerte gracenotane; andre toneval krev framleis avklaring.
    pickup=sum((fraction(n[1]) for n in base.get('optional_pickup',[])),F())
    for grace in base.get('grace_notes',[]):
        measure,note=grace['before']
        at=pickup+sum((fraction(d) for row in base['measures'][:measure] for _,d in row),F())+sum((fraction(d) for _,d in base['measures'][measure][:note]),F())
        for event in events:
            if event['start']==at and event['midi']==midi(grace['pitch']):event['grace']=True
    optional=[]
    initial=sum((fraction(n[1]) for n in base.get('optional_pickup',[])),F())
    if initial:optional.append((F(),initial))
    for m,n in base.get('optional_inner_notes',[]):
        start=initial+sum((fraction(d) for row in base['measures'][:m] for _,d in row),F())+sum((fraction(d) for _,d in base['measures'][m][:n]),F())
        optional.append((start,start+fraction(base['measures'][m][n][1])))
    return song,events,optional

def first_tokens(base):
    """Notar og stavingsplassering i det visuelt kontrollerte førsteverset."""
    result=[]
    _,_,optional_ranges=reference(base)
    position=F()
    tied_ends={tuple(tie['to']) for tie in base.get('ties',[])}
    duplets={tuple(note) for note in base.get('scansion_duplets',[])}
    rows=[(base.get('optional_pickup',[]),[None]*len(base.get('optional_pickup',[])))]+list(zip(base['measures'],base['lyrics']))
    for row_index,(row,words) in enumerate(rows):
        for note_index,((pitch,duration),word) in enumerate(zip(row,words)):
            code=next((c for c,d in VALUES.items() if d==fraction(duration)),None)
            if (row_index-1,note_index) in duplets:
                if fraction(duration)!=VALUES['du']:raise ValueError('Dupletten må ha halvnotelengd på tre halvdels slag')
                code='du'
            if code is None:raise ValueError(f"Ukjend grunnverdi {duration}")
            optional=any(a<=position and position+fraction(duration)<=b for a,b in optional_ranges)
            if (row_index-1,note_index) in tied_ends:
                combined=VALUES[result[-1][1][-1]]+fraction(duration)
                held=next((c for c,d in VALUES.items() if d==combined),None)
                if held is None:raise ValueError(f'Ustøtta bunden varigheit {combined}')
                result[-1][1][-1]=held
            elif word is None and pitch is not None and not optional and result and result[-1][0] is not None:
                result[-1][1].append(code)
            else:result.append((word,[code]))
            position+=fraction(duration)
    return result

def compile_song(source,base):
    song,original_events,original_optionals=reference(base)
    if base.get('play_order'):raise ValueError('Utskriven repetisjon må kalibrerast særskilt')
    duration=fraction(song['duration'])
    boundaries=[fraction(v) for v in source['boundaries']]
    if boundaries[0]!=0 or boundaries[-1]!=duration:raise ValueError(f"{base['id']}: feil yttergrenser {boundaries}, {duration}")
    # Kvar linje får ei eksplisitt taktplassering. Ingen automatisk utfylling.
    result,all_events,offset=[],[],F()
    for verse in source['verses']:
        if verse.get('uncertainty'): continue
        reference_events=[dict(event) for event in original_events]
        optionals=list(original_optionals)
        extensions=[]
        # Berre uttrykkeleg avlesne lengingar: flytt dei seinare tonane,
        # og hald kadensnoten. Dette er ikkje automatisk taktfylling.
        for extension in sorted(verse.get('extensions',[]),key=lambda row:row['at'],reverse=True):
            at=fraction(extension['at']);extra=fraction(extension['extra'])
            candidates=[event for event in reference_events if event['start']==at]
            if len(candidates)!=1 or extra==0:raise ValueError('Rytmeendringa må peike på éin konkret note')
            if candidates[0]['duration']+extra<0:
                raise ValueError('Ei forkorting kan ikkje ta bort meir enn den uttrykkeleg valde tonen')
            end=at+candidates[0]['duration']
            candidates[0]['duration']+=extra
            if candidates[0]['duration']==0:reference_events.remove(candidates[0])
            for event in reference_events:
                if event['start']>at:event['start']+=extra
            optionals=[(a+(extra if a>=end else 0),b+(extra if b>=end else 0)) for a,b in optionals]
            extensions.append(dict(start=float(at),end=float(end),extra=float(extra)))
        verse_duration=duration+sum((fraction(row['extra']) for row in extensions),F())
        is_first=verse['number']==1
        if is_first:
            transcribed=first_tokens(base)
            lines=[];position=F();line=[];end_index=1
            for token in transcribed:
                if position==boundaries[end_index]:lines.append(line);line=[];end_index+=1
                word,codes=token
                stop=position+sum((VALUES[c] for c in codes),F())
                if stop>boundaries[end_index]:raise ValueError(f"{base['id']}: linjebrot inne i førsteversstaving {word}")
                line.append(token);position=stop
            lines.append(line)
            first_lines=lines
        else:
            lines=[first_lines[i] if s=='=' else tokens(s) if isinstance(s,str) else s for i,s in enumerate(verse['lines'])]
        if len(lines)!=len(boundaries)-1:raise ValueError(f"{base['id']} vers {verse['number']}: feil tal linjer")
        rendered=[]
        position=F()
        for line_index,line in enumerate(lines):
            cues=[]
            for word,codes in line:
                token_start=position
                for code in codes:
                    end=position+VALUES[code]
                    overlaps=[e for e in reference_events if e['start']<end and e['start']+e['duration']>position]
                    pitches={e['midi'] for e in overlaps}
                    optional=any(a<=position and end<=b for a,b in optionals) and word is None
                    override=verse.get('pitches',{}).get(str(position))
                    if word is None and not optional:pitch=None
                    elif override is not None:pitch=midi(override)
                    elif len(pitches)==1 and None not in pitches:pitch=next(iter(pitches))
                    elif overlaps and overlaps[0].get('grace') and overlaps[0]['start']==position and len({e['midi'] for e in overlaps if not e.get('grace')})==1:
                        for event in overlaps:
                            a=max(position,event['start']);b=min(end,event['start']+event['duration'])
                            all_events.append(dict(start=float(offset+a),duration=float(b-a),midi=event['midi'],optional_pickup=optional))
                        position=end
                        continue
                    else:raise ValueError(f"{base['id']} vers {verse['number']} ved {position} ({word}, {code}): uavklart toneval {pitches}")
                    all_events.append(dict(start=float(offset+position),duration=float(end-position),midi=pitch,optional_pickup=optional))
                    position=end
                cues.append(dict(kind='pause' if word is None else 'syllable',text=word,signs=[SIGNS[c] for c in codes],tuplets=[2 if c=='du' else c in ('u','t') for c in codes],start=float(offset+token_start),end=float(offset+position)))
            if is_first and position!=boundaries[line_index+1]:raise ValueError(f"{base['id']}: førsteverskalibrering ved linje {line_index+1}")
            rendered.append(dict(chorus=line_index in source.get('chorus_lines',[]),tokens=cues))
        if position!=verse_duration:raise ValueError(f"{base['id']} vers {verse['number']}: total {position}, skal vere {verse_duration}")
        result.append(dict(number=verse['number'],start=float(offset),duration=float(verse_duration),score_extensions=extensions,track_id=base['id'],optional_pickup=any(e['optional_pickup'] for e in all_events if e['start']>=float(offset)),lines=rendered,printed_page=verse['page'],source_image=f'/kjelder/{verse["page"]}.jpg'))
        offset+=verse_duration
    return dict(duration=float(offset),verses=result,events=all_events)
