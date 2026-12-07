// Berre godkjende lenkjer kjem frå redaksjonen. Kjeldetilvisinga står alltid i HTML.
(() => {
  const section = document.querySelector('[data-kjelde-bin]');
  const list = section?.querySelector('[data-kjeldelenkjer]');
  if (!list) return;
  fetch('https://folkedans-redaksjon.vercel.app/api/source-links?bin=' + encodeURIComponent(section.dataset.kjeldeBin), {credentials:'omit'})
    .then(r => { if (!r.ok) throw Error('Utilgjengeleg'); return r.json(); })
    .then(data => {
      if (data.bin !== section.dataset.kjeldeBin || !Array.isArray(data.links)) return;
      const fragment=document.createDocumentFragment();
      for (const link of data.links) {
        let url; try { url=new URL(link.url); } catch { continue; }
        if(url.protocol!=='https:' || !['samla.no','viewer.samla.no','media.digitalarkivet.no'].includes(url.hostname) || url.username || url.password) continue;
        const li=document.createElement('li'),a=document.createElement('a');
        a.href=url.href;
        a.textContent=(link.scope==='manuscript'?'Opne manuskriptet i ':'Opne i ')+link.provider+' ↗';
        li.append(a);
        if(link.note){const p=document.createElement('p');p.textContent=link.note;li.append(p);}
        fragment.append(li);
      }
      list.replaceChildren(fragment);
    }).catch(() => {});
})();
