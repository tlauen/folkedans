const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 10));
async function until(check) {
  for (let i = 0; i < 100; i++) { if (check()) return; await tick(); }
  assert(check(), 'Vilkåret vart ikkje oppfylt');
}
function script(window, file) {
  const node = window.document.createElement('script'); node.src = 'https://local.test/' + file;
  Object.defineProperty(window.document, 'currentScript', {value: node, configurable: true});
  return window.eval(read(file));
}
function dom(html, url = '/') {
  const result = new JSDOM(html.replace(/<script\b[\s\S]*?<\/script>/g, ''), {
    url: 'https://local.test' + url, runScripts: 'dangerously', pretendToBeVisual: true
  });
  result.window.console.error = () => {};
  return result;
}
function app(fetch, prepare) {
  const result = dom(read('index.html'));
  const w = result.window;
  for (const dependency of ['jquery', 'datatables.net', 'papaparse']) w.eval(fs.readFileSync(require.resolve(dependency), 'utf8'));
  script(w, 'skript/kjelder/kjelde-ordliste.js');
  w.KJELDER = [{key:'a',namn:'A',csv:'https://local.test/a.csv'}, {key:'b',namn:'B',csv:'https://local.test/b.csv'}];
  w.fetch = fetch;
  if (prepare) prepare(w);
  script(w, 'skript/app.js');
  return result;
}
const response = text => ({ok: true, text: async () => text});

test('Melodi-kolonnen sorterer etter om rada har melodilenke', async () => {
  const d = app(async () => response('Namn\nA utan melodi\nB med melodi\nC utan melodi'), w => {
    w.danseMelodiar = {
      forRow: row => row.namn === 'B med melodi' ? {id:'b', title:row.namn} : undefined,
      url: () => '/melodi/b/'
    };
  });
  try {
    await until(() => d.window.document.querySelector('#dansTabell tbody a.melodi-knapp'));
    const table = d.window.jQuery('#dansTabell').DataTable();
    table.order([3, 'desc']).draw();
    assert.equal(table.rows({order:'applied'}).data()[0].namn, 'B med melodi');
    table.order([3, 'asc']).draw();
    assert.equal(table.rows({order:'applied'}).data()[2].namn, 'B med melodi');
    assert(d.window.document.querySelector('#dansTabell tbody a.melodi-knapp'));
    assert.equal(table.settings()[0].aoColumns[3].bSortable, true);
  } finally { d.window.close(); }
});

test('Gamal nettverksfeil endrar ikkje ny kategori', async () => {
  let rejectOld;
  const d = app(url => url.endsWith('/a.csv') ? new Promise((_, reject) => rejectOld = reject) : Promise.resolve(response('Namn\nNy kategori')));
  try {
    d.window.document.querySelectorAll('#faner button')[1].click();
    await until(() => d.window.document.querySelector('#dansTabell').textContent.includes('Ny kategori'));
    rejectOld(new Error('Gamal feil'));
    await tick();
    assert(d.window.document.querySelector('#dansTabell').textContent.includes('Ny kategori'));
    assert.equal(d.window.document.querySelector('#aktivNamn').textContent, 'B');
  } finally { d.window.close(); }
});

test('Gamalt resultat etter teiknepause endrar ikkje ny kategori', async () => {
  const frames = [];
  const d = app(async url => response('Namn\n' + (url.endsWith('/a.csv') ? 'Gamal' : 'Ny')), w => { w.requestAnimationFrame = fn => frames.push(fn); });
  try {
    await until(() => frames.length === 1);
    d.window.document.querySelectorAll('#faner button')[1].click();
    await until(() => frames.length === 2);
    frames[0](); await tick();
    assert(!d.window.document.querySelector('#dansTabell').textContent.includes('Gamal'));
    frames[1]();
    await until(() => d.window.document.querySelector('#dansTabell').textContent.includes('Ny'));
  } finally { d.window.close(); }
});

test('CSV-tekst er tekst og farlege lenkjeprotokollar blir avviste', async () => {
  const payload = '<img src=x onerror="window.reviewProof=1">';
  const csv = require('papaparse').unparse([{Namn:payload, Kategori:payload, Vers:payload, Sidetal:payload, Lydopptak:'javascript:alert(1)', Film:'data:text/html,evil'}]);
  const d = app(async () => response(csv));
  try {
    await until(() => d.window.document.querySelector('#dansTabell tbody td'));
    assert(d.window.document.querySelector('#dansTabell tbody').textContent.includes(payload));
    assert.equal(d.window.document.querySelector('#dansTabell tbody img'), null);
    assert.equal(d.window.reviewProof, undefined);
    assert.equal(d.window.document.querySelector('#dansTabell tbody a'), null);
  } finally { d.window.close(); }
});

test('Alle fem gamle CSV-celler gir reine lyd- og filmlenkjer', async () => {
  const rows = JSON.parse(read('verktoy/csv-rettingar.json')).map(item => ({Namn:item.namn, Lydopptak:"", Film:"", Rettleiing:"", [item.kolonne]:item.noverande_verdi}));
  const d = app(async () => response(require('papaparse').unparse(rows)));
  try {
    await until(() => d.window.document.querySelector('#dansTabell tbody a'));
    const anchors = [...d.window.document.querySelectorAll('#dansTabell tbody a')];
    assert.equal(anchors.length, 6);
    for (const a of anchors) { assert(!/["<>\s]/.test(a.getAttribute('href'))); assert(/^https?:/.test(a.href)); }
  } finally { d.window.close(); }
});

test('Fleire URL-ar kan skiljast med komma utan mellomrom', async () => {
  const csv = require('papaparse').unparse([{Namn:'Vise',Lydopptak:'https://example.org/a,https://example.org/b'}]);
  const d = app(async () => response(csv));
  try {
    await until(() => d.window.document.querySelector('#dansTabell tbody a'));
    assert.equal(d.window.document.querySelectorAll('#dansTabell tbody a').length, 2);
  } finally { d.window.close(); }
});

test('Ekstern rettleiing blir bevart saman med NB-sidetal', async () => {
  const d = app(async () => response('Namn,Kjelde,Sidetal,Rettleiing\nVise,NF:S,72,https://example.org/danseguide'));
  try {
    await until(() => d.window.document.querySelector('#dansTabell tbody a'));
    assert(d.window.document.querySelector('a[href="https://example.org/danseguide"]'));
    assert(d.window.document.querySelector('a.sidetal-link[href*="page="]'));
  } finally { d.window.close(); }
});

test('Meny og årstal fungerer når nettlesarcache er sperra', async () => {
  for (const writeOnly of [false, true]) {
    const d = dom('<div id="topp-include"></div><div id="kolofon-include"></div>');
    try {
      Object.defineProperty(d.window, 'sessionStorage', {get() {
        if (!writeOnly) throw new d.window.DOMException('blocked', 'SecurityError');
        return {length:0,getItem:()=>null,setItem:()=>{throw Error('quota')}};
      }});
      d.window.fetch = async url => response(read(String(url).includes('kolofon') ? 'delar/kolofon.html' : 'delar/topp.html'));
      script(d.window, 'skript/inkluder.js');
      await until(() => d.window.document.querySelector('#årstal')?.textContent);
      assert(d.window.document.querySelector('nav.toppmeny'));
      assert.equal(d.window.document.querySelector('#årstal').textContent, String(new Date().getFullYear()));
    } finally { d.window.close(); }
  }
});

test('Ferdigbygd songoversikt og navigasjon treng ingen dataførespurnader', async () => {
  const d = dom(read('innhald/index.html'), '/innhald/');
  try {
    let requests = 0; d.window.fetch = async () => { requests++; throw Error('skal ikkje hentast'); };
    script(d.window, 'skript/kjelder/kjelde-ordliste.js');
    script(d.window, 'skript/inkluder.js');
    script(d.window, 'skript/innhald.js');
    await tick();
    assert.equal(requests, 0);
    assert.equal(d.window.document.querySelectorAll('#songListe .liste-meta').length, 13);
    assert(d.window.document.querySelector('#pdfListe .kjeldeknapp'));
    assert(d.window.document.querySelector('nav a[aria-current="page"][data-nav="innhald"]'));
  } finally { d.window.close(); }
});

test('Alle songar toler både LF og CRLF', async () => {
  for (const slug of fs.readdirSync(path.join(root, 'song'))) {
    const file = 'song/' + slug + '/tekst.md';
    if (!fs.existsSync(path.join(root, file))) continue;
    for (const ending of ['\n', '\r\n']) {
      const d = dom('<main id="song-side"></main>', '/song/' + slug + '/');
      try {
        d.window.fetch = async () => response(read(file).replace(/\r?\n/g, ending));
        script(d.window, 'skript/songtekst.js');
        await until(() => d.window.document.querySelector('main h1'));
        assert(d.window.document.querySelector('main h1').textContent.trim(), slug);
        assert(d.window.document.querySelector('#kjelde').textContent.trim(), slug);
        assert(!d.window.document.querySelector('article').textContent.includes('tittel:'));
      } finally { d.window.close(); }
    }
  }
});

test('Balladetekst lastar ikkje søkedata før eit søk; feil kan prøvast igjen', async () => {
  const d = dom(read('ballade/agnete_og_havmannen/oppskrift1/index.html'), '/ballade/agnete_og_havmannen/oppskrift1/');
  try {
    const requests = []; let fail = true;
    d.window.fetch = async url => {
      requests.push(new URL(url).pathname);
      if (fail) return {ok:false};
      return {ok:true,json:async()=>JSON.parse(read('ballade/sok-oppskrifter.json'))};
    };
    script(d.window, 'ballade/ballade.js'); await tick();
    assert.equal(requests.length, 0);
    const form = d.window.document.querySelector('#ballade-sok');
    d.window.document.querySelector('#ballade-sporsmal').value = 'A 047';
    const submit = () => form.dispatchEvent(new d.window.Event('submit', {cancelable:true}));
    submit(); await until(() => d.window.document.querySelector('#sok-status').textContent.includes('Prøv søket igjen'));
    assert(!d.window.document.querySelector('#ballade-lesar').hidden);
    fail = false; submit();
    await until(() => d.window.document.querySelector('#sok-resultat a'));
    assert(d.window.document.querySelector('#sok-resultat').textContent.includes('Agnete'));
    assert(requests.every(url => url === '/ballade/sok-oppskrifter.json'));
  } finally { d.window.close(); }
});

test('Utgåtte adresser er fjerna og eventuelle vidaresendingar har gyldige mål', () => {
  const manifest = JSON.parse(read('ballade/genererte-sider.json'));
  for (const retired of manifest.retired || []) assert(!fs.existsSync(path.join(root,'ballade',retired,'index.html')));
  for (const [old, target] of Object.entries(manifest.aliases)) {
    // Her treng me berre HTML-innhaldet, ikkje eit heilt nettlesarvindauge
    // for kvar av dei 3714 vidaresendingane.
    const document = JSDOM.fragment(read('ballade/' + old + '/index.html'));
    const fallback = JSDOM.fragment(document.querySelector('noscript').textContent);
    assert.equal(fallback.querySelector('meta[http-equiv="refresh"]').content, '0;url=/ballade/' + target + '/');
    assert(fs.existsSync(path.join(root,'ballade',target,'index.html')));
  }
});


test('Alle seks tidlegare namnlause balladar har titlar, variantlister og registerlenkjer', () => {
  const extras = JSON.parse(read('verktoy/ballade_tillegg.json'));
  const index = JSON.parse(read('ballade/sok-titlar.json'));
  const expectedCounts = {a023:1,c013:1,d046:18,d414:5,e049:2,e133:5};
  for (const extra of extras) {
    const item = index.find(item => item.title === extra.title);
    assert(item, extra.title);
    assert.equal(item.tsb.toLowerCase(), 'tsb ' + extra.code);
    const location = item.url.replace(/^\//,'') + 'index.html';
    const page = new JSDOM(read(location));
    try {
      assert.equal(page.window.document.querySelector('#ballade-lesar h1').textContent, extra.title);
      const variants = [...page.window.document.querySelectorAll('#ballade-lesar table a[href]')];
      assert.equal(variants.length, expectedCounts[extra.code]);
      for (const variant of variants) {
        const sub = new JSDOM(read(variant.getAttribute('href').replace(/^\//,'') + 'index.html'));
        try { assert.equal(sub.window.document.querySelector('#ballade-lesar h1').textContent, extra.title); }
        finally { sub.window.close(); }
      }
    } finally { page.window.close(); }
    for (const location of ['alfabetisk','tsb','gruppe/'+extra.group]) {
      const page = new JSDOM(read('ballade/'+location+'/index.html'));
      try {
        const entry = page.window.document.querySelector('#ballade-lesar a[href="'+item.url+'"]');
        assert(entry, extra.title+' i '+location);
        assert(entry.closest('tr').textContent.includes(extra.title));
      } finally { page.window.close(); }
    }
    assert(!fs.existsSync(path.join(root,'ballade','_'+extra.code)));
  }
});


test('TSB- og BIN-prefiks fungerer i tittelsøket og får rett oppskrift', async () => {
  const row = JSON.parse(read('ballade/sok-oppskrifter.json')).find(row => row.bin === '0001');
  for (const query of ['BIN 0001', 'BIN: 1', 'TSB: A 004', 'A 004']) {
    const d = dom(read('ballade/index.html'), '/ballade/?felt=tittel&q=' + encodeURIComponent(query));
    try {
      d.window.fetch = async () => ({ok:true,json:async()=>[row]});
      script(d.window, 'ballade/ballade.js');
      await until(() => d.window.document.querySelector('.ballade-resultat > li > a'));
      const a = d.window.document.querySelector('.ballade-resultat > li > a');
      assert.equal(new URL(a.href).pathname, row.url, query);
      assert(d.window.document.querySelector('#sok-status').textContent.startsWith('1 av 1'), query);
    } finally { d.window.close(); }
  }
});
