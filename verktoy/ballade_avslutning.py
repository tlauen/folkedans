"""Samla kjeldevising etter viseteksten. Historiske kjelder blir aldri endra."""
import re
from copy import deepcopy
from html import escape
from bs4 import BeautifulSoup
from personregister import resolved_entry, add_reference


def extract_notes(doc):
    """Flytt berre sluttnotane, også når 1997-HTML har uavslutta P-element."""
    doc = deepcopy(doc)
    # Feilforma sluttkodar kan gi to tilstøytande tekstnoder utan ordskilje.
    # Set inn ordskiljet før serialisering, så orda ikkje blir limte saman.
    for text in list(doc.find_all(string=True)):
        previous = text.previous_sibling
        if isinstance(previous, str) and previous and text and previous[-1].isalnum() and text[0].isalnum():
            text.replace_with(' ' + str(text))
    markup = str(doc)
    match = re.search(r'<a\b[^>]*\bname=["\']sluttnote["\'][^>]*>', markup, re.I)
    if not match:
        return doc, '', '', ''
    before, tail = markup[:match.start()], markup[match.start():]
    notes = BeautifulSoup(tail, 'html.parser')
    heading = notes.find(['h1', 'h2'])
    if heading:
        # Eit par kjelder har merknader inni ein uavslutta H2. Behald dei.
        for text in list(heading.find_all(string=True)):
            if 'Ekstra opplysninger' in str(text):
                text.replace_with(str(text).replace('Ekstra opplysninger', '', 1))
                break
        heading.unwrap()
    for anchor in notes.select('a[name="sluttnote"]'):
        anchor.unwrap()
    signature = notes.find('signatur')
    reference = signature.get_text(' ', strip=True) if signature else ''
    if signature:
        # Fjern berre den innleiande referansen, ikkje andre merknader.
        previous = signature.previous_sibling
        if isinstance(previous, str) and re.fullmatch(r'\s*Orig\.?\s*ms\.?\s*', previous, re.I):
            previous.extract()
            signature.decompose()
    # Ei avsluttande reinskrifttilvising høyrer til i kjeldekortet.
    fair_copy = ''
    texts = [x for x in notes.find_all(string=True) if x.strip()]
    if texts:
        last = texts[-1]
        match = re.search(r'\bReinskrift\s+NFS\b.*$', str(last), re.S)
        if match:
            fair_copy = match[0].strip()
            last.replace_with(str(last)[:match.start()])
    # Behald fotnotar, formatering og alle andre kjeldeopplysningar.
    body = notes.body or notes
    content = ''.join(str(x) for x in body.contents)
    content = re.sub(r'^\s*(?:<br\s*/?>\s*)+', '', content)
    return BeautifulSoup(before, 'html.parser'), content, reference, fair_copy


def source_card(reference, links, fair_copy=""):
    items = ''.join('<li><a href="' + escape(x['url'], quote=True) + '">'
                    + ('Opne manuskriptet i ' if x.get('scope') == 'manuscript' else 'Opne i ')
                    + escape(x['provider']) + ' <span aria-hidden="true">↗</span></a>'
                    + ('<p>' + escape(x['note']) + '</p>' if x.get('note') else '') + '</li>' for x in links)
    return ('<aside class="ballade-handskrift" aria-labelledby="handskrift-tittel">'
            '<h2 id="handskrift-tittel">Kjelde og handskrift</h2>'
            '<p class="ballade-handskrift-signatur">' + escape(reference or 'Kjeldetilvising ikkje oppgitt') + '</p>' +
            ('<p class="ballade-reinskrift">' + escape(fair_copy) + '</p>' if fair_copy else '') +
            '<ul class="ballade-kjeldelenkjer" data-kjeldelenkjer>' + items + '</ul></aside>')


def ending(root, row, bin_id, notes, reference, fair_copy, links, contribute_url, source_url):
    add_reference(root, row)
    fields = []
    for role, title in [('singer', 'Songar'), ('collector', 'Innsamlar')]:
        label, url = resolved_entry(root, row, role)
        fields.append((title, '<a href="' + escape(url, quote=True) + '">' + escape(label) + '</a>'))
    fields.append(('Stad', '<a href="' + escape(row['region_url'], quote=True) + '">' + escape(row['region'])
                   + '</a> / <a href="' + escape(row['geo_url'], quote=True) + '">' + escape(row['local']) + '</a>'))
    label, url = resolved_entry(root, row, 'reference')
    fields.append(('Samling', '<a href="' + escape(url, quote=True) + '">' + escape(label) + '</a>'))
    notes_text = BeautifulSoup(notes, 'html.parser').get_text(' ', strip=True).strip(' .')
    result = '<div class="ballade-avslutning" data-kjelde-bin="' + escape(bin_id, quote=True) + '">'
    if notes_text:
        result += '<section class="ballade-merknader" aria-labelledby="sluttnote"><h2 id="sluttnote">Merknader til oppskrifta</h2>' + notes + '</section>'
    else:
        result += '<span id="sluttnote"></span>'
    result += source_card(reference or row['reference'], links, fair_copy)
    result += '<nav class="ballade-utforsk" aria-labelledby="utforsk-tittel"><h2 id="utforsk-tittel">Utforsk vidare</h2><dl>'
    result += ''.join('<div><dt>' + title + '</dt><dd>' + value + '</dd></div>' for title, value in fields)
    result += '</dl></nav><section class="ballade-bidra" aria-labelledby="bidrag-oppskrift-tittel"><div><h2 id="bidrag-oppskrift-tittel">Bidra med kunnskapen din</h2><p>Føreslå endringar, meld feil eller bidra med opplysningar om oppskrifta.</p></div><a class="ballade-bidra-knapp" href="' + escape(contribute_url, quote=True) + '">Send bidrag eller tilbakemelding</a></section>'
    result += '<footer class="ballade-arkivlinje"><p>Balladearkivet 1997 · BIN ' + bin_id + ' · TSB ' + escape(row['tsb']) + ' · <a href="' + escape(source_url, quote=True) + '">Historisk utgåve</a></p></footer><p class="ballade-tilbake"><a href="/ballade/">← Til balladearkivet</a></p></div>'
    return result
