#!/usr/bin/env python3
"""Finn etterprøvbare forslag frå offentlege katalogar. Køyr med --fetch for innhenting.

Svar blir mellomlagra og kan brukast på nytt etter avbrot. Ingen redaksjonsavgjerder
blir overskrivne: dette er eit grunnlag som berre blir importert ved første innlegging.
"""
import argparse
from datetime import datetime, timezone
from pathlib import Path
import json, re, subprocess, hashlib, time, xml.etree.ElementTree as ET
from urllib.parse import urlsplit, parse_qs
from bs4 import BeautifulSoup
ROOT = Path(__file__).resolve().parents[1]
NS = {'m':'http://www.loc.gov/METS/', 'd':'http://www.loc.gov/mods/v3'}
X = '{http://www.w3.org/1999/xlink}'


def roman(value):
    if value.isdigit(): return int(value)
    nums={'I':1,'V':5,'X':10,'L':50,'C':100,'D':500,'M':1000}
    result=0;last=0
    for c in value.upper()[::-1]:
        n=nums[c];result+=n if n>=last else -n;last=max(last,n)
    return result


def berge_notebook_number(text):
    """Notatbokserien F og registerserien H har overlappande nummer."""
    if not re.search(r'Serie og underserie\(r\)\s+F:\s+Rikard Berges notatbøker', text):
        return None
    match = re.search(r'Protokollnr\./tidsrom\s+nr\.\s*([IVXLCDM]+|\d+)\s*/', text)
    return match[1] if match else None


def reference_key(value):
    patterns=[('moem',r'^NFS[.,]?\s*(?:M\.?\s*Moe|Moe\s+M\.?)\s+([IVXLCDM]+|\d+)(?=[\s,.;(]|$)'),
              ('landstad',r'^NFS[.,]?\s*(?:(?:M\.?\s*B\.?\s*)?Landstad)\s+([IVXLCDM]+|\d+)(?=[\s,.;(]|$)'),
              ('ross',r'^NFS[.,]?\s*(?:H\.?\s*|Hans\s+)?Ross\s+([IVXLCDM]+|\d+)(?=[\s,.;(]|$)'),
              ('skar',r'^NFS[.,]?\s*(?:(?:J\.?|Joh\.?|Johs\.?|Johannes)\s*)?Skar\s+([IVXLCDM]+|\d+)(?=[\s,.;(]|$)'),
              ('bugge',r'^NFS[.,]?\s*(?:S\.?\s*|Sophus\s+)Bugge\s+([a-z]|[IVXLCDM]+|\d+)(?=[\s,.;(]|$)'),
              ('hannaas',r'^(?:EFA|EFI|BEFI|BFI|BFS|NIB|NoIB|NFS|BEI)[.,]?\s*(?:T\.?\s*|Torleiv\s+)?Hannaas\s+(\d+)'),
              ('berge',r'^TFM[.,]?\s*(?:R\.?\s*|Rikard\s+)Berge\s+([IVXLCDM]+|\d+)(?=[\s,.;(]|$)')]
    for group,pattern in patterns:
        m=re.search(pattern,value)
        if m:
            token=m[1];return group,token if group=='bugge' and token.islower() else str(roman(token))
    return None


def fetch(url, cache, online):
    target=cache/(hashlib.sha256(url.encode()).hexdigest()+'.txt')
    if target.exists():return target.read_text()
    if not online:raise ValueError('Ikkje mellomlagra: '+url)
    result=subprocess.run(['curl','--fail','-Ls','--max-time','25',url],capture_output=True)
    if result.returncode:raise ValueError('Nedlasting feila: '+url)
    text=result.stdout.decode('utf-8');target.write_text(text);time.sleep(.2);return text


def samla_book(folder, cache, online):
    url='https://samla.no/viewer/sourcefile?id='+folder
    tree=ET.fromstring(fetch(url,cache,online))
    signature=tree.findtext('.//d:identifier[@type="archive signature"]',namespaces=NS)
    parts=[]
    for p in tree.findall('.//m:mptr',NS):
        u=p.get(X+'href','')
        if u.startswith('https://samla.no/viewer/sourcefile?id='):
            child=ET.fromstring(fetch(u,cache,online));identifier=child.findtext('.//d:mods/d:recordInfo/d:recordIdentifier',namespaces=NS)
            pages={}
            for d in child.findall('.//m:structMap[@TYPE="PHYSICAL"]//m:div[@TYPE="page"]',NS):
                label=d.get('ORDERLABEL','').strip();pages.setdefault(label,[]).append(d.get('ORDER'))
            parts.append({'id':identifier,'pages':pages})
    return {'signature':signature,'parts':parts,'url':'https://samla.no/viewer/piresolver?id='+folder}


def main():
    ap=argparse.ArgumentParser();ap.add_argument('--fetch',action='store_true');ap.add_argument('--cache',default='/tmp/ballade-kjelder-cache');args=ap.parse_args()
    cache=Path(args.cache);cache.mkdir(parents=True,exist_ok=True)
    records=json.loads((ROOT/'redaksjon/data/arkiv.json').read_text())['records']
    wanted={reference_key(r['reference']) for r in records};wanted.discard(None)
    books={};errors=[];links=[]
    for group,number in sorted(wanted):
        if group=='berge':continue
        prefixes={'moem':'NFS_MoeM_','landstad':'NFS_Landstad_','ross':'NFS_Ross_','skar':'NFS_Skar_','hannaas':'EFA_Hannaas_'}
        folder=prefixes[group]+number.zfill(3) if group in prefixes else ('NFS_BuggeS_originaler_'+number.upper() if number.islower() else 'NFS_BuggeS_renskrifter_'+number.zfill(3))
        try:
            book=samla_book(folder,cache,args.fetch)
            if reference_key(book['signature'] or '')!=(group,number):raise ValueError('Signatur passar ikkje: '+folder)
            if book['parts']:books[(group,number)]=book
        except Exception as e:errors.append(str(e))
        print('SAMLA',group,number,len(books),flush=True)
    # Katalogen viser berre 50 om gongen. Følg publiserte neste-lenkjer.
    url='https://media.digitalarkivet.no/db/browse?archives%5B%5D=nb-TEMU_arkiv000000000176';seen=set()
    while url and url not in seen:
        seen.add(url)
        try:doc=BeautifulSoup(fetch(url,cache,args.fetch),'html.parser')
        except Exception as e:errors.append(str(e));break
        for row in doc.select('tr.stackable-row'):
            cells=row.find_all('td',recursive=False)
            if len(cells)<2:continue
            title=cells[1].get_text(' ',strip=True)
            m=re.search(r'^(?:\d+-\d+\s*(?:Innholdslister)?\s*:?\s*)?(?:Bok\s+)?(\d+)(?:[.\s:]|$)',title)
            a=row.select_one('a[href*="/db/contents/"]')
            if not m or not a or ('berge',str(int(m[1]))) not in wanted:continue
            u=a['href'].split('?')[0]
            try:
                contents=BeautifulSoup(fetch(u,cache,args.fetch),'html.parser')
                text=contents.get_text(' ',strip=True)
                # Registerbøkene (serie H) har eigne, overlappande nummer.
                # TFM R. Berge viser her til notatbøkene i serie F.
                number=berge_notebook_number(text)
                if not number or roman(number)!=int(m[1]):continue
                pages={}
                for a in contents.select('a[href*="/view/"]'):
                    label=a.get_text(' ',strip=True)
                    if re.fullmatch(r'\d+[ab]?(?:\s*[-–]\s*\d+[ab]?)?',label):pages.setdefault(label,[]).append(a['href'])
                books[('berge',str(int(m[1]))) ]={'signature':'TFM R. Berge '+number, 'url':u, 'pages':pages}
            except Exception as e:errors.append(str(e))
        print('Digitalarkivet katalogside',len(seen),'bøker',len(books),flush=True)
        current=int(parse_qs(urlsplit(url).query).get('page',['1'])[0]);url=next((a['href'].strip() for a in doc.select('a[href]') if '/db/browse?' in a['href'] and parse_qs(urlsplit(a['href'].strip()).query).get('page')==[str(current+1)]),None)
    for r in records:
        key=reference_key(r['reference']);book=books.get(key)
        if not book:continue
        provider='Digitalarkivet' if key[0]=='berge' else 'SAMLA'
        # Berre uttrykkeleg sidetal: ingen berekna offset eller gissing.
        m=re.search(r'(?:,\s*(?:s\.?\s*)?|\bs\.\s*)(\d+[ab]?)(?:\b|f)',r['reference'])
        page=m[1] if m else None;targets=[]
        if page and provider=='SAMLA':
            for part in book['parts']:
                for order in part['pages'].get(page,[]):targets.append('https://samla.no/viewer/image/'+part['id']+'/'+order+'/')
        elif page:
            for label,urls in book['pages'].items():
                lohi=re.fullmatch(r'(\d+)(?:\s*[-–]\s*(\d+))?',label)
                if lohi and page.isdigit() and int(lohi[1])<=int(page)<=int(lohi[2] or lohi[1]):targets.extend(urls)
        targets=list(dict.fromkeys(targets));scope='page' if len(targets)==1 else 'manuscript';target=targets[0] if scope=='page' else book['url']
        evidence='Arkivsignatur samsvarar med '+book['signature']+'. '
        evidence+=('Sidetal '+page+' er knytt til denne biletsida i katalogen.' if scope=='page' else 'Lenkja går til manuskriptet; bestemt tekstside er ikkje fastslått.')
        evidence+=' Teksten er ikkje kontrollert linje for linje.'
        links.append({'id':hashlib.sha256((r['id']+'|'+provider+'|'+book['signature']).encode()).hexdigest()[:24], 'record_id':r['id'],'bin':r['bin'],'provider':provider,'url':target,'scope':scope,'status':'suggested','evidence':evidence,'note':'','reference':r['reference']})
    output={'checked_at':datetime.now(timezone.utc).date().isoformat(),'method':'Eksakt manuskriptsignatur og, når eintydig, katalogført sidetal. Framlegg krev redaksjonell godkjenning.','books':len(books),'records':len(records),'links':links,'errors':errors}
    (ROOT/'redaksjon/data/kjeldekoplingar.json').write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
    print('Ferdig:',len(links),'koplingar;',len(books),'bøker;',len(errors),'avvik',flush=True)

if __name__=='__main__':main()
