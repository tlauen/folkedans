"""Tilgjengeleg vising av eldre HTML; endrar aldri kjeldefilene eller ordlyden."""
from collections import Counter
import re


LAYOUT_INFO = {'ballader_om_ball_eng/om_ballader_eng.html', 'om_ballpro/balpro.html'}


# Nye tekstalternativ er kontrollerte mot dei sju bileta og bilettekstane i
# den engelske artikkelen. Dei er visingsmetadata, ikkje endringar i kjelda.
IMAGE_ALTS = {
    'Balladeartikkel Illustrert_html_4e9287d2.jpg': 'Musical score with English lyrics. The words are transcribed in the following stanzas.',
    'Balladeartikkel Illustrert_html_m1ba64e5e.jpg': 'Gerhard Munthe’s illustration of Åsmund Frægdegjæva: a crowned figure flanked by armed men inside a hall.',
    'Balladeartikkel Illustrert_html_4f50a59.jpg': 'Medieval figures holding hands in a chain dance, with a musician at one end.',
    'Balladeartikkel Illustrert_html_m5770edd2.jpg': 'Historical musical notation with runic text below the notes.',
    'Balladeartikkel Illustrert_html_7a69a142.jpg': 'A copy made in 1480 of Claudius Clavus’s map, with verse fragments among the coastal place names in Greenland.',
    'Balladeartikkel Illustrert_html_m23dad7d9.jpg': 'Two couples in traditional dress demonstrate a handhold for Norwegian song-dance.',
    'Balladeartikkel Illustrert_html_4f6ab13.jpg': 'Gerhard Munthe’s illustration of Lindormen: an armed man and a dragon face three figures in a hall.',
    'Balladeartikkel Illustrert_html_m1975003a.gif': '',
}


def language(doc, path):
    # Språk som kjelda uttrykkjeleg oppgir har prioritet. Registeretikettane er
    # nynorsk grensesnitt. Historiske tekstar blir ikkje språkklassifiserte av KI.
    for node in (doc.body, doc.html):
        if node and node.has_attr('lang'):
            return node['lang']
    return 'nn' if path.startswith('lister/') else ''


def prepare(doc, path, title):
    declared = sorted({tag['lang'] for tag in doc.select('[lang]') if tag['lang']})
    kinds = []
    for image in doc.find_all('img'):
        if image.has_attr('alt'):
            continue
        filename = image.get('src', '').rsplit('/', 1)[-1]
        if filename not in IMAGE_ALTS:
            raise ValueError('Biletet treng eit kontrollert tekstalternativ: ' + path + ': ' + filename)
        image['alt'] = IMAGE_ALTS[filename]
        if image['alt']:
            image.attrs.setdefault('lang', 'en')
        else:
            image['role'] = 'presentation'
    for table in doc.find_all('table'):
        if path.startswith('tekster_html/') or path in LAYOUT_INFO:
            # Berre typografisk oppsett, ikkje datarelasjonar. Role presentation
            # tek bort tabellsemantikken, men bevarer tekst, versnummer og BR.
            table['role'] = 'presentation'
            table['class'] = [*table.get('class', []), 'ballade-oppsett']
            kinds.append('oppsett')
            continue
        if not path.startswith('lister/'):
            raise ValueError('Tabellen treng manuell klassifisering: ' + path)
        # Nokre 1997-tabellar har TR inni TD/TR. Flytt dei eksisterande radene
        # til eitt nivå i same kjelderekkjefølgje; ikkje bygg tekst på nytt.
        rows = list(table.find_all('tr'))
        for row in rows:
            row.extract()
        valid = []
        for row in rows:
            cells = row.find_all(['td', 'th'], recursive=False)
            if not any(cell.get_text(strip=True) or cell.find('img') for cell in cells):
                continue
            valid.append(row)
        if not valid:
            raise ValueError('Tom registertabell: ' + path)
        first = valid[0].find_all(['td', 'th'], recursive=False)
        width = len(first)
        thead = doc.new_tag('thead')
        tbody = doc.new_tag('tbody')
        if width == 3:
            labels = ' '.join(cell.get_text(' ', strip=True).upper() for cell in first)
            if 'TITTEL' not in labels or 'TSB' not in labels:
                raise ValueError('Ukjende kolonneoverskrifter: ' + path)
            for cell in first:
                cell.name = 'th'
                cell['scope'] = 'col'
                cell.attrs.setdefault('lang', 'nn')
                # Den engelske katalogtittelen er identifisert i kjelda.
                for text in list(cell.find_all(string=True)):
                    pattern = r'\(Types of Scandinavian Ballad(?:e)?s\)'
                    match = re.search(pattern, str(text))
                    if match:
                        span = doc.new_tag('span', lang='en')
                        span.string = match[0]
                        text.replace_with(str(text)[:match.start()], span, str(text)[match.end():])
            thead.append(valid.pop(0))
        elif width == 2:
            header = doc.new_tag('tr', attrs={'data-tilgjenge-tillegg': ''})
            for label in ('Oppskrift', 'Kjeldeopplysningar'):
                cell = doc.new_tag('th', scope='col', lang='nn')
                cell.string = label
                header.append(cell)
            thead.append(header)
        else:
            raise ValueError('Ukjend registerstruktur: ' + path)
        for row in valid:
            cells = row.find_all(['td', 'th'], recursive=False)
            if len(cells) == width:
                cells[0].name = 'th'
                cells[0]['scope'] = 'row'
                # Namn, titlar og historiske metadata har ikkje eit dokumentert
                # språkfelt. Berre dei avleidde oppskriftslenkjene er nynorsk.
                for cell in cells:
                    cell.attrs.setdefault('lang', 'nn' if width == 2 and cell is cells[0] else '')
            elif len(cells) == 1 and cells[0].find(['h1', 'h2', 'h3']):
                cells[0]['colspan'] = str(width)
            else:
                raise ValueError('Uavklart registerrad: ' + path)
            tbody.append(row)
        caption = doc.new_tag('caption', attrs={'class': 'berre-skjermlesar', 'lang': 'nn', 'data-tilgjenge-tillegg': ''})
        caption.string = 'Balladeregister' if width == 3 else 'Oppskrifter av ' + (title or 'balladen')
        table.insert(0, caption)
        table.append(thead)
        table.append(tbody)
        table['class'] = [*table.get('class', []), 'ballade-datatabell']
        kinds.append('register-' + str(width))
    for heading in doc.find_all(['h2', 'h3']):
        if heading.get_text(' ', strip=True) == 'Ekstra opplysninger':
            heading.attrs.setdefault('lang', 'nb')
    return {'path': path, 'language': language(doc, path), 'declaredLanguages': declared, 'tables': kinds}


def report(rows):
    return {'sources': len(rows),
            'languages': dict(sorted(Counter(row['language'] or 'uavklart' for row in rows).items())),
            'tables': dict(sorted(Counter(kind for row in rows for kind in row['tables']).items())),
            'policy': 'Berre eksplisitte kjeldespråk; nynorsk grensesnitt og registeretikettar; uavklarte kjeldetekstar har lang="".',
            'records': rows}
