"""Bygg tomme rammer for lydtillegget; all lydvising krev aktiv brytar.

Rammene er ikkje med i dei statiske tekstregistra eller tekstsøket. Nettlesaren
legg dei til først etter at den offentlege lydtenesta har stadfesta at lyd er på.
"""
from pathlib import Path
import json
from register_sider import page
from delingsmetadata import archive_template
ROOT=Path(__file__).resolve().parents[1]

def main():
    template=archive_template((ROOT/'ballade/index.html').read_text())
    for route,title,tsb in [('lydopptak','Lydopptak',''),('signelita','Signelita','D294')]:
        controls = ('<div id="lyd-filterfelt" class="lyd-filterfelt" hidden>'
                    '<label for="lyd-filter">Filtrer lydopptak</label>'
                    '<input id="lyd-filter" type="search" autocomplete="off" placeholder="Tittel, songar, stad eller TSB-nummer">'
                    '<p id="lyd-filter-status" class="liste-meta" role="status"></p></div>') if route == 'lydopptak' else ''
        html=page(template,'Lydopptak', controls + '<p data-lyd-unavailable>Lydtillegget er ikkje tilgjengeleg. Du kan framleis bruke <a href="/ballade/">tekstarkivet og registra</a>.</p><section class="ballade-lydopptak" data-lyd-only="'+title+'" data-lyd-tsb="'+tsb+'" data-lyd-ballade="/ballade/'+route+'/" hidden></section>',[('Lydopptak','/ballade/lydopptak/')])
        html=html.replace('/ballade/lyd.js?v=20261201-framside', '/ballade/lyd.js?v=20261201-filter').replace('/ballade/ballade.css?v=20261201-framside', '/ballade/ballade.css?v=20261201-filter')
        html=html.replace('</head>','<meta name="robots" content="noindex,follow">\n</head>')
        folder=ROOT/'ballade'/route;folder.mkdir(exist_ok=True);(folder/'index.html').write_text(html)
    manifest=ROOT/'ballade/genererte-sider.json'
    data=json.loads(manifest.read_text());data['pages']=sorted(set(data['pages'])|{'lydopptak','signelita'})
    manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print('Bygde to rammesider for det valfrie lydtillegget.')

if __name__=='__main__':main()
