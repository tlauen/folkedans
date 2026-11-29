(() => {
  const root = new URL('./', document.currentScript.src);
  const front = document.getElementById('ballade-framside');
  const reader = document.getElementById('ballade-lesar');
  const results = document.getElementById('sok-resultat');
  const status = document.getElementById('sok-status');
  const input = document.getElementById('ballade-sporsmal');
  const crumbs = document.getElementById('brodsmular');
  const params = new URL(location.href).searchParams;
  let index;
  let searchToken = 0;
  const normal = s => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  function link(text, href) {
    const a = document.createElement('a'); a.textContent = text; a.href = href; return a;
  }
  function searchIndex() {
    if (!index) {
      index = fetch(new URL('sok-titlar.json', root)).then(response => {
        if (!response.ok) throw Error('Søket kunne ikkje lastast.');
        return response.json();
      }).catch(error => { index = null; throw error; });
    }
    return index;
  }
  async function search(query) {
    const token = ++searchToken;
    status.textContent = 'Søkjer …';
    try {
      const data = await searchIndex();
      if (token !== searchToken) return;
      const words = normal(query).split(' ').filter(Boolean);
      const compact = normal(query).replace(/\s/g, '');
      const matches = data.filter(item => {
        const haystack = normal(item.title + ' ' + item.tsb);
        return !words.length || words.every(word => haystack.includes(word)) ||
          normal(item.tsb).replace(/\s/g, '').includes(compact);
      });
      const list = document.createElement('ul'); list.className = 'ballade-resultat';
      for (const item of matches) {
        const li = document.createElement('li'); li.append(link(item.title, item.url));
        const meta = document.createElement('small');
        meta.textContent = `${item.tsb.toUpperCase()} · ${item.variants}`;
        li.append(meta); list.append(li);
      }
      results.replaceChildren(matches.length ? list : document.createTextNode('Ingen treff. Prøv ein del av tittelen eller eit TSB-nummer.'));
      if (front) front.hidden = true;
      reader.hidden = true; results.hidden = false;
      const home = document.createElement('li'); home.append(link('Heim', new URL('../', root)));
      const archive = document.createElement('li'); archive.append(link('Balladearkivet', root));
      const current = document.createElement('li'); current.textContent = 'Søk'; current.setAttribute('aria-current', 'page');
      crumbs.replaceChildren(home, archive, current);
      status.textContent = `${matches.length} av ${data.length} balladetitlar${query ? ` for «${query}»` : ''}.`;
    } catch (error) {
      if (token !== searchToken) return;
      status.textContent = error.message + ' Du kan framleis lese sida og bruke registra. Prøv søket igjen.';
    }
  }
  document.getElementById('ballade-sok').addEventListener('submit', e => {
    e.preventDefault(); const query = input.value.trim(); const url = new URL(root);
    url.searchParams.set('q', query); history.pushState(null, '', url); search(query);
  });
  window.addEventListener('popstate', () => location.reload());
  if (params.has('side')) {
    // Berre eldre lenkjer treng det komplette URL-kartet.
    fetch(new URL('urlar.json', root)).then(response => {
      if (!response.ok) throw Error('Den eldre lenkja kunne ikkje opnast.');
      return response.json();
    }).then(routes => {
      const key = params.get('side');
      const target = Object.hasOwn(routes, key) ? routes[key] : null;
      if (!target) throw Error('Denne eldre arkivadressa er ukjend.');
      const url = new URL(target + '/', root); url.hash = location.hash; location.replace(url);
    }).catch(error => { status.textContent = error.message + ' Bruk søket eller registra.'; });
  } else if (params.has('q')) { input.value = params.get('q'); search(input.value); }
})();
