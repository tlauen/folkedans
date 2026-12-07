// Publiserte manuskriptkoplingar og lesarrøyster. Kjeldetilvisinga står også i HTML.
(() => {
  const section = document.querySelector('[data-kjelde-bin]');
  const list = section?.querySelector('[data-kjeldelenkjer]');
  if (!list) return;
  const api = 'https://folkedans-redaksjon.vercel.app/api/source-links';
  let sessionVoter;
  function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function write(key, value) { try { localStorage.setItem(key, value); } catch { /* Lagring er valfri. */ } }
  function voter() {
    sessionVoter ||= read('folkedans:kjelde-roystar') || crypto.randomUUID();
    write('folkedans:kjelde-roystar', sessionVoter);
    return sessionVoter;
  }
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function voting(link) {
    const group = element('div', undefined, 'kjelde-roysting');
    group.append(element('p', 'Stemmer lenkja med denne oppskrifta?'));
    const buttons = element('div', undefined, 'kjelde-roysteknappar');
    const totals = element('p', undefined, 'kjelde-roystetal');
    totals.setAttribute('aria-live', 'polite');
    const message = element('p', '', 'kjelde-roystemelding');
    message.setAttribute('role', 'status');
    const key = `folkedans:kjelde-royst:${link.id}:${link.revision}`;
    let choice = read(key);
    const controls = [];
    function refresh(up, down) {
      totals.textContent = `Ja: ${up} · Nei: ${down}`;
      for (const {button, rating} of controls) button.setAttribute('aria-pressed', String(choice === rating));
    }
    for (const [rating, label] of [['yes', '👍 Ja'], ['no', '👎 Nei']]) {
      const button = element('button', label);
      button.type = 'button';
      controls.push({button, rating});
      button.addEventListener('click', async () => {
        for (const c of controls) c.button.disabled = true;
        message.textContent = 'Lagrar røysta …';
        try {
          const response = await fetch(api + '/vote', {
            method: 'POST', credentials: 'omit', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({id: link.id, revision: link.revision, voter_id: voter(), rating})
          });
          const result = await response.json();
          if (!response.ok) throw Error(result.error || 'Røysta kunne ikkje lagrast. Prøv igjen.');
          if (result.id !== link.id || result.revision !== link.revision || !Number.isInteger(result.up) || !Number.isInteger(result.down)) throw Error('Røysta kunne ikkje stadfestast. Prøv igjen.');
          choice = rating;
          write(key, rating);
          refresh(result.up, result.down);
          message.textContent = 'Røysta er lagra. Du kan endre henne ved å velje den andre tommelen.';
        } catch (error) {
          message.textContent = error.message || 'Røysta kunne ikkje lagrast. Prøv igjen.';
        } finally {
          for (const c of controls) c.button.disabled = false;
        }
      });
      buttons.append(button);
    }
    refresh(link.up, link.down);
    group.append(buttons, totals, message);
    return group;
  }
  fetch(api + '?bin=' + encodeURIComponent(section.dataset.kjeldeBin) + '&v=2', {credentials: 'omit'})
    .then(r => { if (!r.ok) throw Error('Utilgjengeleg'); return r.json(); })
    .then(data => {
      if (data.bin !== section.dataset.kjeldeBin || !Array.isArray(data.links)) return;
      const fragment = document.createDocumentFragment();
      for (const link of data.links) {
        let url;
        try { url = new URL(link.url); } catch { continue; }
        if (url.protocol !== 'https:' || !['samla.no', 'viewer.samla.no', 'media.digitalarkivet.no'].includes(url.hostname) || url.username || url.password) continue;
        const li = element('li');
        const a = element('a', (link.scope === 'manuscript' ? 'Opne manuskriptet i ' : 'Opne i ') + link.provider + ' ↗');
        a.href = url.href;
        li.append(a);
        li.append(element('p', link.reviewed ? 'Sjekka av redaksjonen' : 'Ikkje sjekka av eit menneske', link.reviewed ? 'kjelde-status kjelde-sjekka' : 'kjelde-status'));
        if (link.note) li.append(element('p', link.note));
        if (link.id && Number.isInteger(link.revision) && Number.isInteger(link.up) && Number.isInteger(link.down)) li.append(voting(link));
        fragment.append(li);
      }
      if (fragment.childNodes.length) fragment.append(element('li', 'Røystene er lesarvurderingar, ikkje fagleg stadfesting. Du kan endre røysta di. Nettlesaren hugsar valet ditt.', 'kjelde-roysteforklaring'));
      list.replaceChildren(fragment);
    }).catch(() => {});
})();
