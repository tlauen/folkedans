const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'skript/skandering.js'),'utf8');
const helpers=source.slice(source.indexOf('    function scoreBeat('),source.indexOf('    function verseAt('));
const context={};vm.runInNewContext(helpers,context);
const {scoreBeat,playbackBeat}=context;
function close(got,expected){assert.ok(Math.abs(got-expected)<1e-8,`${got} != ${expected}`);}

test('fleire lengingar og forkortingar bruker den samla tidsforskyvinga',()=>{
 const verse={score_extensions:[{start:4,end:5,extra:-1},{start:1,end:2,extra:2}]};
 for(const [played,written] of [[.5,.5],[2.5,1.5],[4,2],[5,3],[6,5],[7,6]])close(scoreBeat(verse,played),written);
 for(const [written,played] of [[1.5,2.5],[3,5],[4.5,6],[6,7]])close(playbackBeat(verse,written),played);
});

test('noteklikk og markør er omvende tidskart i alle bygde heilesongspelarar',()=>{
 for(const relative of fs.readdirSync(path.join(root,'melodi'),{recursive:true}).filter(x=>x.endsWith('heile-songen/vers.json')||x.includes('/heile-songen/')&&x.endsWith('/vers.json'))){
  const data=JSON.parse(fs.readFileSync(path.join(root,'melodi',relative),'utf8'));
  if(!data.karaoke?.verses||data.tracks.length!==1)continue;
  const written=JSON.parse(fs.readFileSync(path.join(root,'melodi/data',data.tracks[0].id+'.json'),'utf8')).duration;
  for(const verse of data.karaoke.verses){
   const changes=verse.score_extensions||[];
   if(!changes.length)continue;
   close(scoreBeat(verse,verse.duration),written);
   let previous=-Infinity;
   for(let beat=0;beat<written;beat+=.125){
    const played=playbackBeat(verse,beat);
    assert.ok(played>=previous,relative+' vers '+verse.number);
    previous=played;
    if(changes.some(e=>e.extra===e.start-e.end&&beat>=e.start&&beat<e.end))continue;
    close(scoreBeat(verse,played),beat);
   }
  }
 }
});
