(async () => {
  const root = new URL('./', document.currentScript.src);
  const archive = new URL('arkiv/', root);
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
    front.hidden = true; reader.hidden = true; results.hidden = false;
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
    } catch (error) { status.textContent = error.message + ' Du kan framleis bruke registra.'; front.hidden = false; }
  }
  document.getElementById('ballade-sok').addEventListener('submit', e => {
    e.preventDefault(); const query = input.value.trim(); const url = new URL(root);
    url.searchParams.set('q', query); history.pushState(null, '', url); search(query);
  });
  window.addEventListener('popstate', () => location.reload());
  async function show(path) {
    front.hidden = true; reader.hidden = false; status.textContent = 'Lastar sida …';
    try {
      const notePath = path.replace('.html', '_fnote.html');
      // Footnote files contain the complete text with inline notes and source details.
      const displayPath = routes[notePath] ? notePath : path;
      const source = new URL(displayPath, archive);
      if (!source.href.startsWith(archive.href) || !source.pathname.endsWith('.html') || source.search || source.hash) throw Error('Ugyldig arkivadresse.');
      const response = await fetch(source);
      if (!response.ok) throw Error('Denne sida finst ikkje i den lokale arkivkopien.');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      doc.querySelectorAll('script,style,link,meta,base,iframe,object,embed,form').forEach(el => el.remove());
      doc.querySelectorAll('img').forEach(img => {
        if (/dp_vign|bull_rust/i.test(img.getAttribute('src') || '')) {
          const parent = img.parentElement;
          img.remove();
          if (parent?.tagName === 'A' && !parent.textContent.trim() && !parent.children.length) parent.remove();
        }
      });
      doc.querySelectorAll('*').forEach(el => {
        for (const attr of [...el.attributes]) {
          if (/^on/i.test(attr.name) || ['style','bgcolor','color','face','size','width','height','align','valign','cellspacing','cellpadding','border'].includes(attr.name)) el.removeAttribute(attr.name);
        }
        for (const attr of ['href','src','background']) {
          if (!el.hasAttribute(attr)) continue;
          const value = el.getAttribute(attr);
          const url = new URL(value, source);
          if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) { el.removeAttribute(attr); continue; }
          if (attr === 'href' && url.href.startsWith(archive.href) && url.pathname.endsWith('.html')) {
            const target = url.pathname.slice(archive.pathname.length);
            if (target === displayPath || target === path) el.setAttribute(attr, url.hash || '#ballade-lesar');
            else el.setAttribute(attr, route(target, url.hash));
          } else el.setAttribute(attr, url.href);
        }
      });
      const heading = doc.querySelector('h2,h1');
      const title = heading?.textContent.trim() || doc.title || 'Balladearkivet';
      if (heading) {
        const h1 = doc.createElement('h1'); h1.textContent = title; heading.replaceWith(h1);
      }
      reader.replaceChildren(...doc.body.childNodes);
      reader.querySelectorAll('table').forEach(table => { const wrap = document.createElement('div'); wrap.className = 'ballade-rulle'; table.before(wrap); wrap.append(table); });
      const tools = document.createElement('p'); tools.className = 'ballade-verktoy';
      tools.append(link('Til balladearkivet', root), link('Vis denne sida i historisk utgåve', source)); reader.append(tools);
      const data = await index.catch(() => null);
      const own = data?.titles.find(item => item.path === path);
      const parent = data?.parents[path]?.[0];
      const items = parent ? [{title: parent.title, path: parent.path}] : [];
      if (path.endsWith('_fnote.html')) items.push({title: 'Balladetekst', path: path.replace('_fnote.html','.html')});
      items.push({title: path.endsWith('_fnote.html') ? 'Fotnotar og opplysningar' : own?.title || title});
      breadcrumbs(items); document.title = `${title} – Balladearkivet – folkedans.net`; status.textContent = '';
      if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    } catch (error) {
      status.textContent = error.message;
      reader.replaceChildren(link('Tilbake til balladearkivet', root));
      breadcrumbs([{title:'Sida kunne ikkje lastast'}]);
    }
  }
  const path = document.body.dataset.arkivside;
  if (path) show(path);
  else if (params.has('q')) { input.value = params.get('q'); search(input.value); }
})();
