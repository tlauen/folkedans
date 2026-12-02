const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');

test('Notar blir knytte til rett bok, side og namneform',()=>{
  const dom=new JSDOM('',{url:'https://example.org/prosjekt/',runScripts:'outside-only'});
  const w=dom.window;
  w.eval(fs.readFileSync(path.join(root,'skript/kjelder/melodiar.js'),'utf8'));
  const script=w.document.createElement('script');script.src='https://example.org/prosjekt/skript/melodi-register.js';
  Object.defineProperty(w.document,'currentScript',{value:script});
  w.eval(fs.readFileSync(path.join(root,'skript/melodi-register.js'),'utf8'));
  const register=w.danseMelodiar;
  const row={namn:'  Falkvord Lommannsson ',kjelde:'NF:S',sidetal:'120'};
  assert.equal(register.forRow(row).id,'falkvord-lommannsson');
  assert.equal(register.forRow({...row,kjelde:'ND'}),undefined);
  assert.equal(register.forRow({...row,sidetal:'121'}),undefined);
  assert.equal(register.forRow({...row,namn:'Ein annan song'}),undefined);
  assert.equal(register.forRow({namn:'Nordlandsvisa',kjelde:'NF:S',sidetal:'183'}).id,'nordlandsvisa');
  assert.equal(register.forRow({namn:'Ormen lange',kjelde:'NF:S',sidetal:'282'}).tracks.length,2);
  assert.equal(register.url(register.forRow(row)),'https://example.org/prosjekt/melodi/falkvord-lommannsson/');
  dom.window.close();
});
