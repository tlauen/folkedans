import {test} from 'node:test';
import assert from 'node:assert/strict';
import {musicXmlPrompt, tuneMusicXmlPrompt} from '../lib/musicxml-prompt.ts';

test('Songprompten krev versvise, etterprøvbare kjeldeutsnitt', () => {
  assert.match(musicXmlPrompt, /Versvise kjeldeutsnitt er standard/);
  assert.match(musicXmlPrompt, /venstre, topp, høgre og botn/);
  assert.match(musicXmlPrompt, /fleire utsnitt i leserekkjefølgje/);
  assert.match(musicXmlPrompt, /Kontroller kvart utsnitt visuelt/);
  assert.match(musicXmlPrompt, /Ikkje bruk heile boksida som erstatning/);
  assert.match(musicXmlPrompt, /Manglande eller uavklarte utsnitt/);
  assert.doesNotMatch(tuneMusicXmlPrompt, /Versvise kjeldeutsnitt er standard/);
});
