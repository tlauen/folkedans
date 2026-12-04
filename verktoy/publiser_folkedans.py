#!/usr/bin/env python3
"""Hent godkjende listedata; Google-bidrag kjem berre inn som framlegg."""
import json,os,urllib.request,sys,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE='https://folkedans-redaksjon.vercel.app'
def request(url,body=None,token=None):
    data=None if body is None else json.dumps(body).encode()
    req=urllib.request.Request(url,data=data,headers={**({'Content-Type':'application/json'} if body is not None else {}),**({'Authorization':'Bearer '+token} if token else {})})
    with urllib.request.urlopen(req,timeout=65) as r:return json.load(r)
def main():
    oidc=request(os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']+'&audience='+BASE,token=os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN'])['value']
    if len(sys.argv)>1 and sys.argv[1]=='completed':
        snapshot=json.loads((ROOT/'redaksjon/data/publisert-folkedans.json').read_text())
        commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
        request(BASE+'/api/folkedans/worker',{'operation':'published','revision':snapshot['revision'],'commit':commit},oidc)
        return
    for key in ['songdans','turdans','songleik','bygdedans','runddans','dans1900']:
        try:request(BASE+'/api/folkedans/worker',{'category':key},oidc)
        except Exception as e:print('Google-innlesing feila for '+key+'; bevarer publiserte data. '+type(e).__name__)
    data=request(BASE+'/api/folkedans/snapshot')
    if not isinstance(data.get('rows'),list) or len(data['rows'])<1:raise ValueError('Manglande listedata')
    path=ROOT/'redaksjon/data/publisert-folkedans.json';content=json.dumps(data,ensure_ascii=False,indent=2)+'\n'
    path.write_text(content)
    try: pending=request(BASE+'/api/folkedans/status')['pending']
    except Exception: pending=True
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'],'a') as output: output.write('needs_publish='+('true' if pending else 'false')+'\n')
if __name__=='__main__':main()
