const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
// Exercise the player's actual timing methods without audio hardware.
const source = fs.readFileSync(require('node:path').join(__dirname, '../skript/notespelar.js'), 'utf8');
const methods = source.slice(source.indexOf('    secondsPerQuarter() {'), source.indexOf('    currentPosition() {'));
const Player = vm.runInNewContext(`(class { ${methods} })`);
const player = new Player();
player.tempo = 100;
player.song = {
  tempo: 100, beat_unit: 1, duration: 10,
  measures: [{start: 0, duration: 2}, {start: 2, duration: 2}, {start: 4, duration: 3}, {start: 7, duration: 3}],
  tempo_changes: [{start: 4, quarter_tempo: 168}],
};
assert.equal(player.performanceTime(4), 2.4);
player.earlyTempo = true;
assert.equal(player.playbackTempoChanges()[0].start, 2);
assert(Math.abs(player.performanceTime(4) - (1.2 + 120/168)) < 1e-9);
for (const beat of [0, 1, 2, 3, 4, 7, 10]) {
  assert(Math.abs(player.performanceBeat(player.performanceTime(beat)) - beat) < 1e-8);
}
assert.equal(player.song.tempo_changes[0].start, 4);
player.earlyTempo = false;
assert.equal(player.performanceTime(4), 2.4);
player.song.tempo_changes = [{start: 0, quarter_tempo: 100}, {start: 4, quarter_tempo: 168}];
player.earlyTempo = true;
assert.equal(player.playbackTempoChanges()[0].start, 0);
console.log('Temposkifte: normal, éin takt før, av/på og posisjonsmarkør OK.');
