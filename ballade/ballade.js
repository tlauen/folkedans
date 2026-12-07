(() => {
  'use strict';
  const root = new URL('./', document.currentScript.src);
  const front = document.getElementById('ballade-framside');
  const intro = document.getElementById('ballade-innleiing');
  const reader = document.getElementById('ballade-lesar');
  const results = document.getElementById('sok-resultat');
  const status = document.getElementById('sok-status');
  const input = document.getElementById('ballade-sporsmal');
  const crumbs = document.getElementById('brodsmular');
  const filters = document.getElementById('ballade-filter');
  const reset = document.getElementById('sok-nullstill');
  const names = ['felt', 'gruppe', 'stad', 'samlar', 'kjelde', 'songar', 'tid'];
  const controls = Object.fromEntries(names.map(name => [name, document.getElementById('sok-' + name)]));
  const searchableFilters = new Map();
  const pageSize = 25;
  let activeRoute = location.pathname + location.search;
  function setHistory(method, url) {
    history[method](null, '', url);
    activeRoute = location.pathname + location.search;
  }
  let index, searchToken = 0, compareToken = 0, filtersReady = false;
  const normal = s => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s/g, ' ');
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  function link(text, href) { const a = el('a', text); a.href = href; return a; }
  function button(text, handler) {
    const node = el('button', text); node.type = 'button'; node.addEventListener('click', handler); return node;
  }
  function indexed(row) {
    return {...row,
      titleKey: normal(row.title + ' ' + row.sourceTitle + ' ' + row.tsb + ' ' + row.bin),
      textKey: normal(row.text), refrainKey: normal(row.refrain),
      metaKey: normal([row.raw, row.collector, row.collectorGroup, row.singer, row.singerGroup, row.date, row.reference, row.referenceGroup].join(' '))
    };
  }
  function searchIndex() {
    if (!index) index = fetch(new URL('sok-oppskrifter.json?v=20261201-filterval', root)).then(response => {
      if (!response.ok) throw Error('Søket kunne ikkje lastast.');
      return response.json();
    }).then(data => data.map(indexed)).catch(error => { index = null; throw error; });
    return Promise.all([index, window.balladeAudio?.ready]).then(([data]) =>
      [...data, ...(window.balladeAudio?.searchRows() || []).map(indexed)]);
  }
  // Nedtrekket brukar det opphavlege SELECT-feltet som lagra filterverdi.
  // Tekstfeltet søkjer berre i vala; Enter eller klikk stadfestar valet.
  function makeSearchable(select) {
    const label = document.querySelector('label[for="' + select.id + '"]');
    const wrapper = el('div', undefined, 'ballade-kombival');
    const field = el('input'); field.type = 'text'; field.autocomplete = 'off';
    field.id = select.id + '-val'; field.className = 'ballade-kombival-input';
    field.setAttribute('role', 'combobox'); field.setAttribute('aria-autocomplete', 'list');
    field.setAttribute('aria-expanded', 'false');
    const popup = el('div', undefined, 'ballade-kombival-liste');
    popup.id = select.id + '-liste'; popup.setAttribute('role', 'listbox'); popup.hidden = true;
    popup.setAttribute('aria-label', label.textContent);
    field.setAttribute('aria-controls', popup.id);
    const toggle = el('button', undefined, 'ballade-kombival-knapp');
    toggle.type = 'button'; toggle.tabIndex = -1;
    toggle.setAttribute('aria-label', 'Vis val: ' + label.textContent);
    wrapper.append(field, toggle, popup); select.after(wrapper);
    label.htmlFor = field.id; select.hidden = true;
    let visible = [], optionRows = [], active = -1;
    function close() {
      popup.hidden = true; field.setAttribute('aria-expanded', 'false');
      field.removeAttribute('aria-activedescendant');
    }
    function placePopup() {
      if (popup.hidden) return;
      const rect = field.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0;
      const bottom = top + (viewport?.height || window.innerHeight);
      const below = bottom - rect.bottom - 12, above = rect.top - top - 12;
      const upwards = below < 220 && above > below;
      popup.classList.toggle('ballade-kombival-over', upwards);
      popup.style.maxHeight = 'min(18rem, ' + Math.max(44, upwards ? above : below) + 'px)';
    }
    window.addEventListener('scroll', placePopup, {capture: true, passive: true});
    window.addEventListener('resize', placePopup);
    window.visualViewport?.addEventListener('resize', placePopup);
    window.visualViewport?.addEventListener('scroll', placePopup);
    function sync() {
      field.value = select.selectedOptions[0]?.textContent || '';
      close();
    }
    function activate(index, scroll = true) {
      optionRows[active]?.setAttribute('aria-selected', 'false');
      active = index;
      const option = optionRows[active];
      option?.setAttribute('aria-selected', 'true');
      if (option) {
        field.setAttribute('aria-activedescendant', option.id);
        if (scroll) option.scrollIntoView({block: 'nearest'});
      } else field.removeAttribute('aria-activedescendant');
    }
    function choose(index) {
      if (!visible[index]) return;
      select.value = visible[index].value;
      sync();
      select.dispatchEvent(new Event('change', {bubbles: true}));
    }
    function show(query) {
      const words = normal(query).trim().split(/\s+/).filter(Boolean);
      visible = [...select.options].filter(option => words.every(word => normal(option.textContent).includes(word)));
      popup.replaceChildren(); optionRows = []; active = -1;
      visible.forEach((option, index) => {
        const row = el('div', option.textContent, 'ballade-kombival-val');
        row.id = popup.id + '-' + index; row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', 'false'); optionRows.push(row);
        row.addEventListener('pointerdown', event => event.preventDefault());
        row.addEventListener('pointermove', () => activate(index, false));
        row.addEventListener('click', () => choose(index));
        popup.append(row);
      });
      if (!visible.length) {
        const empty = el('p', 'Ingen val passar søket.', 'liste-meta');
        empty.setAttribute('role', 'option'); empty.setAttribute('aria-disabled', 'true');
        empty.setAttribute('aria-selected', 'false'); popup.append(empty);
      }
      popup.hidden = false; field.setAttribute('aria-expanded', 'true');
      placePopup();
      activate(query ? (visible.length ? 0 : -1) : visible.findIndex(option => option.value === select.value));
    }
    field.addEventListener('focus', () => { field.select(); show(''); });
    field.addEventListener('pointerdown', event => {
      if (document.activeElement !== field) { event.preventDefault(); field.focus(); field.select(); }
    });
    field.addEventListener('input', () => show(field.value));
    field.addEventListener('blur', sync);
    field.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (popup.hidden) show('');
        else activate(Math.max(0, Math.min(visible.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (popup.hidden) show(''); else choose(active);
      } else if (event.key === 'Escape') { event.preventDefault(); sync(); }
    });
    toggle.addEventListener('pointerdown', event => event.preventDefault());
    toggle.addEventListener('click', () => {
      const open = !popup.hidden;
      field.focus();
      if (open) sync(); else { field.select(); if (popup.hidden) show(''); }
    });
    document.addEventListener('pointerdown', event => { if (!wrapper.contains(event.target)) sync(); });
    select.addEventListener('change', sync);
    sync();
    return {sync};
  }
  function facetValues(row, key) {
    const value = row[key];
    return (Array.isArray(value) ? value : [value]).filter(Boolean);
  }
  async function fillFilters() {
    const data = await searchIndex();
    if (filtersReady) return data;
    for (const [name, key] of [['stad', 'region'], ['samlar', 'collectorGroup'], ['kjelde', 'referenceGroup'], ['songar', 'singerGroup'], ['tid', 'period']]) {
      const selected = controls[name].value;
      const first = controls[name].options[0];
      controls[name].replaceChildren(first);
      const available = new Set(data.flatMap(row => facetValues(row, key)));
      // Behald eit valt filter om det valfrie lydtillegget blir slått av.
      if (selected) available.add(selected);
      const values = [...available].sort((a, b) => a.localeCompare(b, 'nn'));
      for (const value of values) {
        const label = name !== 'tid' ? value : value === 'uavklart' ? 'Uavklart datering' : value + '–' + (Number(value) + 99);
        const option = el('option', label); option.value = value; controls[name].append(option);
      }
      controls[name].value = values.includes(selected) ? selected : '';
    }
    for (const name of ['stad', 'samlar', 'kjelde', 'songar']) {
      if (!searchableFilters.has(name)) searchableFilters.set(name, makeSearchable(controls[name]));
      searchableFilters.get(name).sync();
    }
    filtersReady = true;
    return data;
  }
  function stateFromURL() {
    const params = new URL(location.href).searchParams;
    input.value = params.get('q') || '';
    for (const name of names) {
      const value = params.get(name) || (name === 'felt' ? 'alle' : '');
      controls[name].value = [...controls[name].options].some(o => o.value === value) ? value : (name === 'felt' ? 'alle' : '');
    }
    searchableFilters.forEach(widget => widget.sync());
    if (names.some(name => params.has(name))) filters.open = true;
    reset.hidden = false;
  }
  function queryURL(page = 1) {
    const url = new URL(root);
    url.searchParams.set('q', input.value.trim());
    for (const name of names) if (controls[name].value && !(name === 'felt' && controls[name].value === 'alle')) url.searchParams.set(name, controls[name].value);
    if (page > 1) url.searchParams.set('p', page);
    return url;
  }
  function showResults(label) {
    if (front) front.hidden = true;
    if (intro) intro.hidden = true;
    reader.hidden = true; results.hidden = false; reset.hidden = false;
    const home = el('li'); home.append(link('Heim', new URL('../', root)));
    const archive = el('li'); archive.append(link('Balladearkivet', root));
    const current = el('li', label); current.setAttribute('aria-current', 'page');
    crumbs.replaceChildren(home, archive, current);
  }
  function wordsFor(query) {
    const queryNormal = normal(query).trim();
    const bin = queryNormal.match(/^bin[:\s]*(\d{1,4})$/);
    if (bin) return [bin[1].padStart(4, '0')];
    const code = queryNormal.match(/^(?:tsb[:\s]*)?([a-f])\s*(\d{1,3})([a-z]?)$/);
    return code ? [code[1] + code[2].padStart(3, '0') + code[3]] : queryNormal.split(/\s+/).filter(Boolean);
  }
  function highlighted(text, words) {
    const fragment = document.createDocumentFragment();
    if (!words.length) { fragment.append(text); return fragment; }
    // Søkjeformer kan ha ulik lengd (æ → ae); bevar teikna i kjelda.
    let key = '', offsets = [], position = 0;
    for (const character of text) {
      const folded = normal(character);
      key += folded;
      for (let n = 0; n < folded.length; n++) offsets.push([position, position + character.length]);
      position += character.length;
    }
    const ranges = [];
    for (const word of words) {
      let offset = 0, found;
      while ((found = key.indexOf(word, offset)) !== -1) {
        ranges.push([offsets[found][0], offsets[found + word.length - 1][1]]);
        offset = found + Math.max(word.length, 1);
      }
    }
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const range of ranges) {
      const last = merged.at(-1);
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else merged.push([...range]);
    }
    let cursor = 0;
    for (const [start, end] of merged) {
      fragment.append(text.slice(cursor, start), el('mark', text.slice(start, end))); cursor = end;
    }
    fragment.append(text.slice(cursor)); return fragment;
  }
  function excerpt(row, words) {
    const text = controls.felt.value === 'omkvede' ? row.refrain : row.text;
    const offset = words.length ? normal(text).indexOf(words[0]) : 0;
    const start = Math.max(0, offset - 75);
    return (start ? '… ' : '') + text.slice(start, start + 240) + (text.length > start + 240 ? ' …' : '');
  }
  async function search(page = 1) {
    const token = ++searchToken;
    status.textContent = 'Søkjer …';
    try {
      const data = await fillFilters();
      if (token !== searchToken) return;
      const words = wordsFor(input.value);
      const matches = data.filter(row => {
        if (controls.gruppe.value && row.tsb[0] !== controls.gruppe.value) return false;
        if (controls.stad.value && row.region !== controls.stad.value) return false;
        if (controls.samlar.value && row.collectorGroup !== controls.samlar.value) return false;
        if (controls.kjelde.value && !facetValues(row, 'referenceGroup').includes(controls.kjelde.value)) return false;
        if (controls.songar.value && !facetValues(row, 'singerGroup').includes(controls.songar.value)) return false;
        if (controls.tid.value && row.period !== controls.tid.value) return false;
        const haystack = controls.felt.value === 'tittel' ? row.titleKey : controls.felt.value === 'tekst' ? row.textKey :
          controls.felt.value === 'omkvede' ? row.refrainKey : row.titleKey + ' ' + row.textKey + ' ' + row.metaKey;
        return words.every(word => haystack.includes(word));
      }).sort((a, b) => a.title.localeCompare(b.title, 'nn') || a.tsb.localeCompare(b.tsb) || Number(a.variant) - Number(b.variant));
      const pages = Math.max(1, Math.ceil(matches.length / pageSize));
      page = Math.min(Math.max(1, Math.floor(Number(page)) || 1), pages);
      setHistory('replaceState', queryURL(page));
      const heading = el('h1', 'Søkeresultat'); heading.tabIndex = -1;
      const list = el('ul', undefined, 'ballade-resultat');
      for (const row of matches.slice((page - 1) * pageSize, page * pageSize)) {
        const target = new URL(row.url, root);
        if (words.length) target.searchParams.set('treff', input.value.trim());
        target.searchParams.set('fra', location.pathname + location.search);
        const li = el('li'); const a = link(row.audioOnly ? `${row.title} – berre lydopptak` : `${row.title} – oppskrift ${row.variant}`, target); a.replaceChildren(highlighted(a.textContent, words));
        const meta = el('small', row.audioOnly ? `TSB ${row.tsb} · ${row.singer} · Folkemusikkarkivet i Telemark` : `TSB ${row.tsb} · BIN ${row.bin} · ${row.date || 'udatert'} · ${row.raw || 'stad ikkje oppgitt'} · ${row.collector}`);
        const snippet = el('p'); snippet.append(highlighted(excerpt(row, words), words));
        li.append(a, meta, snippet); list.append(li);
      }
      const pagination = el('nav', undefined, 'ballade-sider'); pagination.setAttribute('aria-label', 'Resultatsider');
      function pageLink(text, number) {
        const a = link(text, queryURL(number));
        a.addEventListener('click', event => { event.preventDefault(); setHistory('pushState', a.href); search(number).then(() => headingFocus()); });
        return a;
      }
      if (page > 1) pagination.append(pageLink('← Førre', page - 1));
      pagination.append(el('span', `Side ${page} av ${pages}`));
      if (page < pages) pagination.append(pageLink('Neste →', page + 1));
      results.replaceChildren(heading, matches.length ? list : el('p', 'Ingen treff. Prøv færre ord eller fjern eit filter.'), pagination);
      showResults('Søk');
      status.textContent = matches.some(row => row.audioOnly) ? `${matches.length} treff, inkludert balladar med berre lydopptak.` : `${matches.length} av ${data.length} oppskrifter${input.value.trim() ? ` for «${input.value.trim()}»` : ''}.`;
    } catch (error) {
      if (token === searchToken) status.textContent = error.message + ' Du kan framleis lese sida og bruke registra. Prøv søket igjen.';
    }
  }
  window.addEventListener('ballade-audio-change', () => {
    filtersReady = false;
    if (new URL(location.href).searchParams.has('q')) search();
    else if (filters.open) fillFilters().catch(() => { status.textContent = 'Filtera kunne ikkje oppdaterast.'; });
  });
  function headingFocus() { results.querySelector('h1')?.focus(); }
  filters.addEventListener('toggle', () => {
    if (filters.open) fillFilters().catch(() => { status.textContent = 'Filtera kunne ikkje lastast. Lukk og opne filtera for å prøve igjen.'; });
  });
  document.getElementById('ballade-sok').addEventListener('submit', event => {
    event.preventDefault(); ++compareToken; setHistory('pushState', queryURL()); search().then(headingFocus);
  });
  for (const control of Object.values(controls)) control.addEventListener('change', () => {
    ++compareToken; setHistory('pushState', queryURL()); search();
  });
  window.addEventListener('popstate', () => {
    // Hopp-lenkjer og noteanker skal flytte fokus utan å laste sida på nytt.
    if (location.pathname + location.search !== activeRoute) location.reload();
  });

  function sourceReference(source) {
    const signature = source.querySelector('signatur')?.textContent.trim() || source.closest('#ballade-lesar')?.querySelector('.ballade-handskrift-signatur')?.textContent.trim();
    const title = source.querySelector('h1')?.textContent.trim() || 'Balladeoppskrift';
    return `${title}. Balladearkivet 1997. BIN ${source.dataset.bin}, TSB ${source.dataset.tsb}.${signature ? ' ' + signature + '.' : ''} ${new URL(location.pathname, location.origin).href}`;
  }
  function readingCopy(source) {
    const copy = source.cloneNode(true);
    const ending = source.parentElement?.querySelector('.ballade-avslutning');
    for (const selector of ['.ballade-merknader', '.ballade-handskrift']) {
      const part = ending?.querySelector(selector);
      if (part) copy.append(part.cloneNode(true));
    }
    // Klona leseflater har ikkje dei opphavlege hendingslyttarane for røysting.
    for (const form of copy.querySelectorAll('.kjelde-roysting, .kjelde-roysteforklaring')) form.remove();
    return copy;
  }
  function copyReference(source) {
    return button('Kopier kjeldereferanse', async () => {
      const text = sourceReference(source);
      try {
        if (!navigator.clipboard?.writeText) throw Error('Utklippstavla er utilgjengeleg');
        await navigator.clipboard.writeText(text); status.textContent = 'Kjeldereferansen er kopiert.';
      } catch {
        const field = el('textarea'); field.value = text; field.readOnly = true;
        field.setAttribute('aria-label', 'Kjeldereferanse – kopier teksten');
        const old = reader.querySelector('.referanse-kopi'); if (old) old.remove();
        field.className = 'referanse-kopi'; reader.prepend(field); field.focus(); field.select();
        status.textContent = 'Merk referansen og kopier han med tastaturet eller menyen.';
      }
    });
  }
  function prefixAnchors(source, prefix) {
    const names = new Map();
    for (const node of source.querySelectorAll('[id], a[name]')) {
      for (const attr of ['id', 'name']) if (node.hasAttribute(attr)) {
        const old = node.getAttribute(attr); names.set(old, prefix + old); node.setAttribute(attr, prefix + old);
      }
    }
    for (const node of source.querySelectorAll('[aria-labelledby], [aria-describedby]')) {
      for (const attr of ['aria-labelledby', 'aria-describedby']) if (node.hasAttribute(attr)) {
        node.setAttribute(attr, node.getAttribute(attr).split(/\s+/).map(name => names.get(name) || name).join(' '));
      }
    }
    for (const a of source.querySelectorAll('a[href]')) {
      const url = new URL(a.href, location.href);
      let name;
      try { name = decodeURIComponent(url.hash.slice(1)); } catch { continue; }
      if (names.has(name)) {
        const target = new URL(location.href);
        target.hash = names.get(name);
        a.href = target.href;
        a.addEventListener('click', () => {
          // Samanlikningsvala kan ha endra queryen sidan panelet vart lasta.
          const current = new URL(location.href);
          current.hash = names.get(name);
          a.href = current.href;
        });
      }
    }
    return source;
  }
  function setupReader() {
    const source = reader.querySelector('.ballade-oppskrift');
    if (!source) return;
    const bar = el('div', undefined, 'ballade-handlingar');
    const params = new URL(location.href).searchParams;
    const from = params.get('fra');
    if (from) {
      try {
        const url = new URL(from, root);
        if (url.origin === root.origin && url.pathname === root.pathname && url.searchParams.has('q')) bar.append(link('← Tilbake til søket', url));
      } catch { /* Ei ugyldig returlenkje skal ikkje hindre lesing. */ }
    }
    bar.append(button('Samanlikn oppskrifter', async () => {
      status.textContent = 'Lastar oppskrifter …';
      try {
        const data = await searchIndex();
        const sameBallad = data.filter(row => row.tsb === source.dataset.tsb)
          .sort((a, b) => Number(a.variant) - Number(b.variant));
        const current = sameBallad.findIndex(row => row.bin === source.dataset.bin);
        if (current < 0) throw Error('Oppskrifta manglar i søkjeindeksen.');
        if (sameBallad.length < 2) {
          status.textContent = 'Det finst berre éi oppskrift av denne balladen i arkivet.';
          return;
        }
        const other = sameBallad[(current + 1) % sameBallad.length];
        const url = new URL(root); url.searchParams.set('samanlikn', source.dataset.bin + ',' + other.bin);
        location.assign(url);
      } catch { status.textContent = 'Oppskriftene kunne ikkje lastast. Prøv igjen.'; }
    }), button('Fullskjermlesing', () => {
      const dialog = el('dialog', undefined, 'ballade-fullskjerm');
      dialog.setAttribute('aria-label', 'Fullskjermlesing: ' + (source.querySelector('h1')?.textContent.trim() || 'balladeoppskrift'));
      const opener = document.activeElement;
      const close = button('Lukk fullskjerm (Esc)', () => dialog.close());
      dialog.append(close, prefixAnchors(readingCopy(source), 'full-'));
      dialog.addEventListener('close', () => { dialog.remove(); document.body.classList.remove('ballade-dialog-open'); opener?.focus(); });
      document.body.append(dialog); document.body.classList.add('ballade-dialog-open'); dialog.showModal(); close.focus();
    }), button('Skriv ut / lag PDF', () => window.print()), copyReference(source));
    reader.prepend(bar);
    const printURL = el('p', sourceReference(source), 'ballade-utskriftsreferanse'); reader.append(printURL);
    const words = wordsFor(params.get('treff') || '');
    if (words.length) {
      const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const text of nodes) if (words.some(word => normal(text.textContent).includes(word))) text.replaceWith(highlighted(text.textContent, words));
      const first = source.querySelector('mark');
      if (first) {
        const jump = button('Gå til første teksttreff', () => { first.tabIndex = -1; first.focus(); first.scrollIntoView({block: 'center'}); });
        bar.append(jump);
      }
    }
  }
  async function compare(ids) {
    const token = ++compareToken;
    status.textContent = 'Lastar samanlikninga …';
    try {
      const data = await searchIndex();
      if (token !== compareToken) return;
      let selected = ids.map(id => data.find(row => row.bin === id));
      if (selected.length !== 2 || selected.some(row => !row)) throw Error('Vel to gyldige BIN-nummer for samanlikning.');
      const heading = el('h1', 'Samanlikn oppskrifter'); heading.tabIndex = -1;
      const back = link('← Til oppskrifta', selected[0].url);
      const layout = el('div', undefined, 'ballade-samanlikning');
      const tabs = el('div', undefined, 'ballade-samanlikn-faner'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Vel oppskrift på smal skjerm');
      const panels = [], tabButtons = [];
      function activate(n) {
        panels.forEach((panel, i) => { panel.classList.toggle('aktiv', i === n); tabButtons[i].setAttribute('aria-selected', String(i === n)); tabButtons[i].tabIndex = i === n ? 0 : -1; });
      }
      for (let n = 0; n < 2; n++) {
        const panel = el('section', undefined, 'ballade-samanlikn-panel'); panel.id = 'samanlikn-panel-' + n;
        panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', 'samanlikn-fane-' + n);
        const tab = button(n === 0 ? 'Venstre oppskrift' : 'Høgre oppskrift', () => activate(n));
        tab.id = 'samanlikn-fane-' + n; tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', panel.id);
        tab.addEventListener('keydown', event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - n; activate(next); tabButtons[next].focus(); } });
        tabButtons.push(tab); tabs.append(tab); panels.push(panel); layout.append(panel);
        const label = el('label', 'Finn ei oppskrift (tittel, TSB eller BIN)');
        const field = el('input'); field.type = 'search'; field.id = 'samanlikn-sok-' + n; label.htmlFor = field.id;
        const selectLabel = el('label', 'Vel oppskrift'); const select = el('select'); select.id = 'samanlikn-val-' + n; selectLabel.htmlFor = select.id;
        const help = el('p', undefined, 'liste-meta'); help.setAttribute('role', 'status');
        function options() {
          const words = wordsFor(field.value);
          const matches = data.filter(row => words.length ? words.every(word => row.titleKey.includes(word)) : row.tsb === selected[n].tsb)
            .sort((a, b) => a.tsb.localeCompare(b.tsb) || Number(a.variant) - Number(b.variant));
          const visible = words.length ? matches.slice(0, 60) : [...matches];
          if (!visible.some(row => row.bin === selected[n].bin)) visible.unshift(selected[n]);
          select.replaceChildren(...visible.map(row => { const option = el('option', `${row.title} · oppskrift ${row.variant} · ${row.tsb} · BIN ${row.bin} · ${row.date || 'udatert'} · ${row.raw}`); option.value = row.bin; return option; }));
          select.value = selected[n].bin;
          help.textContent = `${matches.length} treff${words.length && matches.length > 60 ? ' – viser dei første 60. Skriv meir for å avgrense.' : ''}. Utan søkjeord blir oppskrifter med same TSB viste.`;
        }
        field.addEventListener('input', options); options();
        const body = el('div', 'Lastar teksten …', 'samanlikn-tekst');
        let loadToken = 0;
        async function load() {
          const mine = ++loadToken;
          body.textContent = 'Lastar teksten …';
          try {
            const row = selected[n]; const response = await fetch(new URL(row.url, root));
            if (!response.ok) throw Error('Oppskrifta kunne ikkje lastast.');
            const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
            const source = doc.querySelector('.ballade-oppskrift');
            if (!source) throw Error('Oppskrifta manglar tekst.');
            if (mine !== loadToken || token !== compareToken) return;
            const heading = el('h2'); heading.append(link(`Oppskrift ${row.variant} · BIN ${row.bin} · TSB ${row.tsb}`, row.url));
            body.replaceChildren(heading, prefixAnchors(readingCopy(source), 'side-' + n + '-'), el('p', row.reference || 'Kjeldetilvising ikkje oppgitt'));
          } catch (error) {
            if (mine !== loadToken || token !== compareToken) return;
            body.replaceChildren(el('p', error.message), button('Prøv igjen', load));
          }
        }
        select.addEventListener('change', () => {
          selected[n] = data.find(row => row.bin === select.value);
          const url = new URL(root); url.searchParams.set('samanlikn', selected.map(row => row.bin).join(',')); setHistory('pushState', url);
          options(); load();
        });
        panel.append(label, field, selectLabel, select, help, body); load();
      }
      results.replaceChildren(heading, back, el('p', 'Les to oppskrifter saman. På mobil vel du oppskrift med fanene.'), tabs, layout);
      showResults('Samanlikning'); activate(0); status.textContent = 'To oppskrifter med uendra tekst og merknader.'; heading.focus();
    } catch (error) { if (token === compareToken) status.textContent = error.message + ' Bruk søket eller registra.'; }
  }
  window.addEventListener('beforeprint', () => document.querySelector('dialog.ballade-fullskjerm[open]')?.close());
  setupReader();
  const params = new URL(location.href).searchParams;
  input.value = params.get('q') || '';
  if (params.has('side')) {
    fetch(new URL('urlar.json', root)).then(response => {
      if (!response.ok) throw Error('Den eldre lenkja kunne ikkje opnast.');
      return response.json();
    }).then(routes => {
      const key = params.get('side'); const target = Object.hasOwn(routes, key) ? routes[key] : null;
      if (!target) throw Error('Denne eldre arkivadressa er ukjend.');
      const url = new URL(target + '/', root); url.hash = location.hash; location.replace(url);
    }).catch(error => { status.textContent = error.message + ' Bruk søket eller registra.'; });
  } else if (params.has('samanlikn')) compare(params.get('samanlikn').split(','));
  else if (params.has('q') || names.some(name => params.has(name))) {
    fillFilters().then(() => { stateFromURL(); search(params.get('p') || 1); }).catch(error => { status.textContent = error.message + ' Prøv søket igjen.'; });
  }
})();
