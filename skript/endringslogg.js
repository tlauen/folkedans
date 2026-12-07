// Same, statiske endringslogg i eit tilgjengeleg dialogvindauge og på eiga side.
(() => {
  if (window.__ENDRINGSLOGG_LOADED) return;
  window.__ENDRINGSLOGG_LOADED = true;
  const script = document.currentScript;
  const pageURL = new URL('../endringslogg/', script.src);
  const cssURL = new URL('../stilar/endringslogg.css?v=20261207', script.src);
  let cachedPage, opening = false;
  const names = {folkedans: 'Folkedans.net', balladearkivet: 'Balladearkivet'};
  function tabs(content, initial, prefix, onSelect) {
    const bar = content.querySelector('[data-logg-faner]');
    const sections = Array.from(content.querySelectorAll('[data-logg-site]'));
    bar.hidden = false;
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', 'Vel nettstad');
    let selected = Object.hasOwn(names, initial) ? initial : 'folkedans';
    const buttons = sections.map(section => {
      const site = section.dataset.loggSite;
      section.id = prefix + site;
      const button = document.createElement('button');
      button.type = 'button'; button.id = prefix + 'tab-' + site;
      button.textContent = names[site]; button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', section.id);
      section.setAttribute('role', 'tabpanel'); section.setAttribute('aria-labelledby', button.id);
      function select(focus) {
        selected = site;
        for (const item of sections) item.hidden = item !== section;
        for (const other of buttons) {
          const active = other === button;
          other.setAttribute('aria-selected', String(active)); other.tabIndex = active ? 0 : -1;
        }
        if (focus) button.focus();
        onSelect?.(site);
      }
      button.addEventListener('click', () => select(false));
      button.addEventListener('keydown', event => {
        const index = buttons.indexOf(button);
        const next = event.key === 'ArrowRight' ? (index + 1) % buttons.length : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
        if (next < 0) return;
        event.preventDefault(); buttons[next].click(); buttons[next].focus();
      });
      bar.append(button); return button;
    });
    buttons[sections.findIndex(section => section.dataset.loggSite === selected)].click();
    return site => buttons[sections.findIndex(section => section.dataset.loggSite === site) >= 0 ? sections.findIndex(section => section.dataset.loggSite === site) : 0].click();
  }
  const standalone = document.querySelector('.endringslogg-side [data-endringslogg-innhald]');
  if (standalone) {
    const choose = tabs(standalone, location.hash.slice(1), '', site => history.replaceState(null, '', '#' + site));
    window.addEventListener('hashchange', () => choose(location.hash.slice(1)));
  }
  async function style() {
    if (document.querySelector('link[href*="/stilar/endringslogg.css"]')) return;
    await new Promise((resolve, reject) => {
      const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = cssURL.href;
      link.onload = resolve; link.onerror = reject; document.head.append(link);
    });
  }
  document.addEventListener('click', async event => {
    const opener = event.target.closest?.('a[data-endringslogg]');
    if (!opener || standalone || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof HTMLDialogElement === 'undefined') return;
    event.preventDefault();
    if (opening || document.querySelector('.endringslogg-dialog[open]')) return;
    opening = true;
    try {
      cachedPage ||= fetch(pageURL, {credentials: 'omit'}).then(r => { if (!r.ok) throw Error('Utilgjengeleg'); return r.text(); }).catch(error => { cachedPage = null; throw error; });
      const [markup] = await Promise.all([cachedPage, style()]);
      const source = new DOMParser().parseFromString(markup, 'text/html').querySelector('[data-endringslogg-innhald]');
      if (!source) throw Error('Manglar endringslogg');
      const dialog = document.createElement('dialog'); dialog.className = 'endringslogg-dialog'; dialog.setAttribute('aria-labelledby', 'endringslogg-dialog-tittel');
      const top = document.createElement('div'); top.className = 'endringslogg-topp';
      const title = document.createElement('h2'); title.id = 'endringslogg-dialog-tittel'; title.textContent = 'Endringslogg';
      const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Lukk'; close.setAttribute('aria-label', 'Lukk endringsloggen'); close.addEventListener('click', () => dialog.close());
      top.append(title, close);
      const content = source.cloneNode(true); content.classList.add('endringslogg-innhald');
      const more = document.createElement('p'); more.className = 'endringslogg-meir';
      const link = document.createElement('a'); link.textContent = 'Opne endringsloggen som eiga side'; more.append(link);
      tabs(content, location.pathname.includes('/ballade') ? 'balladearkivet' : 'folkedans', 'dialog-logg-', site => { link.href = pageURL.href + '#' + site; });
      dialog.append(top, content, more); document.body.append(dialog); window.fixRootLinks?.();
      dialog.addEventListener('click', event => {
        const anchor = event.target.closest?.('a[href]');
        if (anchor && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !anchor.target) dialog.close();
      });
      dialog.addEventListener('close', () => { dialog.remove(); document.body.classList.remove('endringslogg-open'); opener.focus({preventScroll: true}); });
      dialog.addEventListener('click', e => { if (e.target !== dialog) return; const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); });
      document.body.classList.add('endringslogg-open'); dialog.showModal(); close.focus();
    } catch {
      location.assign(pageURL.href);
    } finally { opening = false; }
  });
})();
