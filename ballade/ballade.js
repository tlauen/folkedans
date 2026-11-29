(async () => {
  const root = new URL('./', document.currentScript.src);
  const front = document.getElementById('ballade-framside');
  const reader = document.getElementById('ballade-lesar');
  const results = document.getElementById('sok-resultat');
  const status = document.getElementById('sok-status');
  const input = document.getElementById('ballade-sporsmal');
  const crumbs = document.getElementById('brodsmular');
  const params = new URL(location.href).searchParams;
  const routes = await fetch(new URL('urlar.json', root)).then(r => { if (!r.ok) throw Error('URL-kartet kunne ikkje lastast.'); return r.json(); });
  const route = (path, hash = '') => {
    const url = new URL(root);
    if (path && routes[path]) url.pathname += routes[path] + '/';
    url.hash = hash;
    return url.href;
  };
  document.querySelectorAll('a[href*="?side="]').forEach(a => {
    const old = new URL(a.href); a.href = route(old.searchParams.get('side'), old.hash);
  });
  const normal = s => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const link = (text, href) => { const a = document.createElement('a'); a.textContent = text; a.href = href; return a; };
  function breadcrumbs(items = []) {
    crumbs.replaceChildren();
    const home = document.createElement('li'); home.append(link('Heim', new URL('../', root))); crumbs.append(home);
    const main = document.createElement('li');
    if (items.length) main.append(link('Balladearkivet', root)); else { main.textContent = 'Balladearkivet'; main.setAttribute('aria-current', 'page'); }
    crumbs.append(main);
    items.forEach((item, i) => {
      const li = document.createElement('li');
      if (item.path && i < items.length - 1) li.append(link(item.title, route(item.path)));
      else { li.textContent = item.title; li.setAttribute('aria-current', 'page'); }
      crumbs.append(li);
    });
  }
  const index = fetch(new URL('sok.json', root)).then(r => { if (!r.ok) throw Error('Søkeindeksen kunne ikkje lastast.'); return r.json(); });
  // The reader can still display a page if the optional search index fails.
  index.catch(() => {});
  async function search(query) {
    if (front) front.hidden = true; reader.hidden = true; results.hidden = false;
    results.replaceChildren(); breadcrumbs([{title: 'Søk'}]);
    status.textContent = 'Søkjer …';
    try {
      const data = await index;
      const words = normal(query).split(' ').filter(Boolean);
      const compact = normal(query).replace(/\s/g, '');
      const matches = data.titles.filter(item => {
        const haystack = normal(item.title + ' ' + item.tsb);
        return !words.length || words.every(word => haystack.includes(word)) || normal(item.tsb).replace(/\s/g, '').includes(compact);
      });
      status.textContent = `${matches.length} av ${data.titles.length} balladetitlar${query ? ` for «${query}»` : ''}.`;
      if (!matches.length) { results.textContent = 'Ingen treff. Prøv ein del av tittelen eller eit TSB-nummer.'; return; }
      const list = document.createElement('ul'); list.className = 'ballade-resultat';
      for (const item of matches) {
        const li = document.createElement('li'); li.append(link(item.title, route(item.path)));
        const meta = document.createElement('small'); meta.textContent = `${item.tsb.toUpperCase()} · ${item.variants}`; li.append(meta); list.append(li);
      }
      results.append(list);
    } catch (error) { status.textContent = error.message + ' Du kan framleis bruke registra.'; if (front) front.hidden = false; else reader.hidden = false; }
  }
  document.getElementById('ballade-sok').addEventListener('submit', e => {
    e.preventDefault(); const query = input.value.trim(); const url = new URL(root);
    url.searchParams.set('q', query); history.pushState(null, '', url); search(query);
  });
  window.addEventListener('popstate', () => location.reload());
  if (params.has('side') && routes[params.get('side')]) {
    location.replace(route(params.get('side'), location.hash));
  } else if (params.has('q')) { input.value = params.get('q'); search(input.value); }
})();
