/* Valfritt lydtillegg. Ingen offentleg lydvising utan positivt svar frå tenesta.
 * Av-brytaren blir kontrollert på nytt kvart 30. sekund og når sida får fokus.
 * Originaltekst, statiske tekstregister og tekstindeks blir aldri endra her.
 */
(() => {
  'use strict';
  const endpoint = 'https://folkedans-redaksjon.vercel.app/api/audio';
  let titles = [], catalogue;
  let state = {enabled:false,recordings:[],ballads:[]}, fingerprint = '', request = 0;
  const el = (tag, text) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text;return n; };
  const link = (text,url) => {const a=el('a',text);a.href=url;return a;};
  const code = value => (value||'').toUpperCase().replace(/^TSB\s*/, '').replace(/\s/g,'');
  const audioFilter=document.getElementById('lyd-filter');
  function searchKey(text) {
    return text.toLocaleLowerCase('nn').replace(/æ/g,'ae').replace(/ø/g,'o')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }
  function filterRecordings() {
    const controls=document.getElementById('lyd-filterfelt');
    const overview=document.querySelector('[data-lyd-only="Lydopptak"]');
    if(!audioFilter || !controls || !overview)return;
    const rows=[...overview.querySelectorAll('[data-lyd-sok]')];
    controls.hidden=!state.enabled || !rows.length;
    const status=document.getElementById('lyd-filter-status');
    if(controls.hidden){status.textContent='';return;}
    const query=searchKey(audioFilter.value.trim());
    const tsb=query.match(/^(?:tsb[:\s]*)?([a-f])\s*(\d{1,3})$/);
    const words=tsb?[tsb[1]+tsb[2].padStart(3,'0')]:query.split(/\s+/).filter(Boolean);
    let matches=0;
    for(const row of rows){
      row.hidden=!words.every(word=>row.dataset.lydSok.includes(word));
      if(row.hidden)row.querySelectorAll('audio').forEach(player=>player.pause());
      else matches++;
    }
    overview.querySelectorAll('.lyd-gruppe').forEach(group=>{
      group.hidden=![...group.querySelectorAll('[data-lyd-sok]')].some(row=>!row.hidden);
    });
    status.textContent=matches+' av '+rows.length+' lydopptak'+(matches?'':'. Ingen treff. Prøv eit anna namn, ein stad eller eit TSB-nummer.');
  }
  audioFilter?.addEventListener('input',filterRecordings);
  function stopMedia(root) {root.querySelectorAll('audio').forEach(a=>{a.pause();a.removeAttribute('src');a.load();});}
  function applicable(r,section) {
    if(section.dataset.lydOnly==='Lydopptak')return true;
    return code(r.tsb)===code(section.dataset.lydTsb);
  }
  function render(section) {
    stopMedia(section);section.replaceChildren();section.hidden=true;
    if(!state.enabled || section.dataset.lydRecord)return;
    const recordings=state.recordings.filter(r=>applicable(r,section));
    if(!recordings.length)return;
    const audioOnly=section.dataset.lydOnly;
    const title=audioOnly==='Lydopptak'?'Høyr balladane':audioOnly?'Høyr '+audioOnly:'Høyr balladen';
    section.id=section.id || 'lydopptak';
    section.append(el('h2',title));
    if(audioOnly && audioOnly!=='Lydopptak')section.append(el('p','TSB '+section.dataset.lydTsb+' · Berre lydopptak – ingen tekstoppskrift i arkivet.'));
    section.append(el('p','Opptaka er kopla til balladetype etter TSB-nummer, titlar og alternative namn i kjeldene. Same balladetype kan ha ulike titlar og tekstvariantar.'));
    const groups=new Map();
    for(const r of recordings){const tsb=code(r.tsb);if(!groups.has(tsb))groups.set(tsb,[]);groups.get(tsb).push(r);}
    for(const [tsb,items] of groups){
    const ballad=titles.find(b=>code(b.tsb)===tsb) || state.ballads.find(b=>code(b.tsb)===tsb);
    const group=el('section');group.className='lyd-gruppe';group.id='lyd-'+tsb;
    if(audioOnly==='Lydopptak'){
      const heading=el('h3');heading.append(ballad?link(ballad.title,ballad.url):document.createTextNode(items[0].title));heading.append(' · TSB '+tsb);group.append(heading);
    }
    const list=el('ul');list.className='lyd-liste';
    for(const r of items){
      const li=el('li');
      if(audioOnly==='Lydopptak')li.dataset.lydSok=searchKey([r.title,r.singer,r.place,'TSB '+code(r.tsb),ballad?.title||''].join(' '));
      li.append(el(audioOnly==='Lydopptak'?'h4':'h3',r.title));li.append(el('p',[r.singer,r.place,'TSB '+r.tsb].filter(Boolean).join(' · ')));

      const player=el('audio');player.controls=true;player.preload='none';player.src=r.file_url;player.setAttribute('aria-label',r.title+' med '+r.singer);
      const error=el('p','Lydfila kunne ikkje spelast av. Prøv igjen seinare.');error.hidden=true;error.setAttribute('role','status');player.addEventListener('error',()=>{if(player.getAttribute('src'))error.hidden=false;});
      li.append(player,error);
      const credit=el('p');credit.className='lyd-kjelde';
      const sourceName=r.source_name || 'Folkemusikkarkivet i Telemark';
      credit.append('Kjelde: ',r.source_page?link(sourceName,r.source_page):document.createTextNode(sourceName));
      if(r.source_url)credit.append(' · ',link('Originalopptaket',r.source_url));
      li.append(credit);
      if(r.note)li.append(el('p',r.note));
      if(r.record_url)li.append(link('Sjå den tilknytte tekstoppskrifta',r.record_url));
      list.append(li);
    }
    group.append(list);section.append(group);
    }
    section.hidden=false;
  }
  function decorateLinks(){
    document.querySelectorAll('[data-lyd-icon]').forEach(n=>{
      if(!state.enabled || !state.recordings.some(r=>code(r.tsb)===n.dataset.lydIcon))n.remove();
    });
    if(!state.enabled)return;
    const available=new Set(state.recordings.map(r=>code(r.tsb)));
    const ballads=[...titles,...state.ballads];
    document.querySelectorAll('#ballade-lesar a[href], #sok-resultat a[href]').forEach(a=>{
      if(a.hasAttribute('data-lyd-icon') || a.closest('.ballade-lydopptak'))return;
      const url=new URL(a.href,location.href);
      if(url.origin!==location.origin || /\/oppskrift[^/]*\/$/.test(url.pathname))return;
      const row=a.closest('tr');
      const rowCode=row && Array.from(row.querySelectorAll('th,td')).map(cell=>code(cell.textContent)).find(value=>/^[A-F]\d{3}[A-Z]?$/.test(value));
      const b=ballads.find(b=>url.pathname===b.url)
        || (rowCode && ballads.find(b=>code(b.tsb)===rowCode));
      if(!b || !available.has(code(b.tsb)))return;
      if(a.nextElementSibling?.hasAttribute('data-lyd-icon'))return;
      const icon=link('',b.url+'#lydopptak');icon.dataset.lydIcon=code(b.tsb);
      icon.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/></svg>';
      icon.setAttribute('aria-label','Høyr lydopptak av '+b.title);icon.title='Lydopptak tilgjengeleg';a.after(icon);
    });
  }
  function registerExtras(){
    document.querySelectorAll('[data-lyd-extra]').forEach(n=>n.remove());
    const entrance=document.querySelector('[data-lyd-framside]');
    if(entrance)entrance.hidden=!state.enabled || !state.recordings.length;
    if(!state.enabled || !state.recordings.length)return;
    const path=location.pathname;
    const reader=document.getElementById('ballade-lesar');
    if(['/ballade/alfabetisk/','/ballade/tsb/','/ballade/gruppe/riddarballadar/'].includes(path) && state.ballads.length && reader){
      const block=el('section');block.dataset.lydExtra='';block.className='lyd-register';block.append(el('h2','Balladar med berre lydopptak'));
      const ul=el('ul');for(const b of state.ballads){const li=el('li');li.append(link(b.title+' · TSB '+b.tsb+' · berre lydopptak',b.url));ul.append(li);}block.append(ul);reader.append(block);
    }
    const front=document.getElementById('ballade-framside');
    if(front && !entrance){const p=el('p');p.dataset.lydExtra='';p.append(link('Høyr lydopptak av balladane →','/ballade/lydopptak/'));front.querySelector('h2')?.before(p);}
  }
  function apply(next){
    const key=JSON.stringify(next);if(key===fingerprint)return;fingerprint=key;state=next;
    document.querySelectorAll('.ballade-lydopptak').forEach(render);
    filterRecordings();registerExtras();decorateLinks();
    const only=document.querySelector('[data-lyd-only]');
    if(only){const visible=!only.hidden;const unavailable=document.querySelector('[data-lyd-unavailable]');if(unavailable)unavailable.hidden=visible;
      const heading=document.querySelector('#ballade-lesar > h1');if(heading)heading.textContent=visible?only.dataset.lydOnly:'Lydtillegget er ikkje tilgjengeleg';
      document.title=(visible?only.dataset.lydOnly:'Lydopptak')+' – Balladearkivet – folkedans.net';
    }
    window.dispatchEvent(new Event('ballade-audio-change'));
  }
  async function refresh(){
    const mine=++request;
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),6000);
    try{const response=await fetch(endpoint,{cache:'no-store',credentials:'omit',signal:controller.signal});if(!response.ok)throw Error('Lydtenesta svarar ikkje');const data=await response.json();
      if(data.enabled && Array.isArray(data.recordings) && data.recordings.length)await loadCatalogue();
      if(mine===request)apply(data.enabled && Array.isArray(data.recordings) && Array.isArray(data.ballads)?data:{enabled:false,recordings:[],ballads:[]});
    }catch{if(mine===request)apply({enabled:false,recordings:[],ballads:[]});}finally{clearTimeout(timeout);}
  }
  window.balladeAudio={
    ready:null,
    searchRows:()=>state.enabled?state.ballads.map(b=>({title:b.title,sourceTitle:b.title,tsb:b.tsb,url:b.url,audioOnly:true,bin:'',variant:'',text:'',refrain:'',raw:'',collector:'',collectorGroup:'',referenceGroup:'Folkemusikkarkivet i Telemark',singerGroup:[...new Set(state.recordings.filter(r=>r.tsb===b.tsb).map(r=>r.singer).filter(Boolean))],singer:state.recordings.filter(r=>r.tsb===b.tsb).map(r=>r.singer).join(' · '),date:'',reference:'Folkemusikkarkivet i Telemark',region:'Telemark',period:'uavklart'})):[],
    refresh
  };
  function loadCatalogue(){
    if(!catalogue)catalogue=Promise.all(['/ballade/sok.json','/ballade/urlar.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Registeret kunne ikkje lastast');return r.json();})))
    .then(([index,routes])=>{titles=index.titles.filter(b=>routes[b.path]).map(b=>({...b,url:'/ballade/'+routes[b.path]+'/'}));})
    .catch(()=>{catalogue=null;});
    return catalogue;
  }
  window.balladeAudio.ready=refresh();
  const observer=new MutationObserver(()=>decorateLinks());
  for(const id of ['ballade-lesar','sok-resultat']){const root=document.getElementById(id);if(root)observer.observe(root,{childList:true,subtree:true});}
  setInterval(refresh,30000);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
