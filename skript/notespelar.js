/* Pianospelar for kontrollerte, statiske avskrifter. Ingen PDF-/notetolking i nettlesaren. */
(() => {
  'use strict';
  const register = window.danseMelodiar;
  if (!register) return;
  const sampleNotes = [[57,'A3'],[60,'C4'],[63,'Ds4'],[66,'Fs4'],[69,'A4'],[72,'C5'],[75,'Ds5'],[78,'Fs5'],[81,'A5']];
  let context, activePlayer, dialog, modalPlayer, returnFocus;
  const samples = new Map();
  const nearest = midi => sampleNotes.reduce((a,b) => Math.abs(a[0]-midi) <= Math.abs(b[0]-midi) ? a : b);
  const clock = seconds => `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;

  async function piano(midi) {
    const [key,file] = nearest(midi);
    if (!samples.has(key)) {
      const request = fetch(new URL(`melodi/piano/${file}.mp3`,register.root))
        .then(response => { if (!response.ok) throw Error('Pianolyden kunne ikkje hentast.'); return response.arrayBuffer(); })
        .then(buffer => context.decodeAudioData(buffer))
        .catch(error => { samples.delete(key); throw error; });
      samples.set(key,request);
    }
    return {key,buffer:await samples.get(key)};
  }

  class Player {
    constructor(element) {
      this.element = element;
      this.nodes = new Set();
      this.position = 0; this.playing = false; this.loadToken = 0; this.playToken = 0;
      element.innerHTML = `
        <div class="note-variant"><label>Melodi <select data-note="variant"></select></label></div>
        <p class="note-source" data-note="source"></p>
        <p class="note-comment" data-note="comment"></p>
        <div class="note-controls">
          <button type="button" class="note-play" data-note="play" disabled>Spel melodi</button>
          <button type="button" data-note="stop" disabled>Stopp</button>
          <label>Tempo <output data-note="tempo-value">80</output> slag/min
            <input type="range" data-note="tempo" min="40" max="160" step="5" value="80">
          </label>
          <label class="note-repeat"><input type="checkbox" data-note="repeat"> Gjenta</label>
        </div>
        <label class="note-seek-label">Plass i melodien <span data-note="time">0:00</span>
          <input type="range" data-note="seek" min="0" max="1" value="0" step="0.125" disabled>
        </label>
        <label class="note-volume">Lydstyrke
          <input type="range" data-note="volume" min="0" max="100" value="65" step="5">
        </label>
        <p role="status" data-note="status">Vel ein melodi.</p>
        <p class="note-links"><a data-note="book" target="_blank" rel="noopener">Sjå notane i boka</a></p>
        <p class="note-credit">Piano: <a href="https://github.com/Tonejs/audio/tree/master/salamander" target="_blank" rel="noopener">Salamander Grand Piano</a> av Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>`;
      this.controls = Object.fromEntries([...element.querySelectorAll('[data-note]')].map(node => [node.dataset.note,node]));
      const c = this.controls;
      c.play.addEventListener('click',()=>this.playing ? this.pause('På pause.') : this.play());
      c.stop.addEventListener('click',()=>this.stop());
      c.variant.addEventListener('change',()=>this.load(c.variant.value));
      c.tempo.addEventListener('input',()=>{
        this.position=this.currentPosition(); this.tempo=Number(c.tempo.value); c['tempo-value'].value=this.tempo;
        if(this.playing)this.schedule(); this.paint();
      });
      c.seek.addEventListener('input',()=>{
        this.position=Number(c.seek.value);
        if(this.playing)this.schedule();else c.play.textContent=this.position?'Hald fram':'Spel melodi';
        this.paint();
      });
      c.volume.addEventListener('input',()=>{if(this.gain)this.gain.gain.setTargetAtTime(Number(c.volume.value)/100,context.currentTime,.01);});
    }

    setGroup(group, preferred) {
      this.stop();this.group=group;
      const c=this.controls;c.variant.replaceChildren();
      for(const track of group.tracks){const option=document.createElement('option');option.value=track.id;option.textContent=track.variant || group.title;c.variant.append(option);}
      c.variant.closest('.note-variant').hidden=group.tracks.length===1;
      c.source.textContent=`${group.source_title}, side ${group.table_page}.`;
      this.load(group.tracks.some(t=>t.id===preferred)?preferred:group.tracks[0].id);
    }

    async load(id) {
      this.stop();this.song=null;
      const token=++this.loadToken, c=this.controls;
      c.play.disabled=true;c.seek.disabled=true;c.variant.value=id;
      c.status.textContent='Hentar melodien …';
      const track=this.group.tracks.find(t=>t.id===id);
      c.book.href=track.source_url;c.comment.textContent=track.comment || '';
      try {
        const response=await fetch(new URL(track.file,register.root));
        if(!response.ok)throw Error('Melodien kunne ikkje hentast.');
        const song=await response.json();
        if(token!==this.loadToken)return;
        if(!Array.isArray(song.events)||!Number.isFinite(song.duration)||song.duration<=0
          ||song.events.some(n=>!Number.isFinite(n.start)||!Number.isFinite(n.duration)||n.duration<=0
            ||n.start<0||(n.midi!==null&&(!Number.isInteger(n.midi)||n.midi<21||n.midi>108))))throw Error('Notefila er ikkje gyldig.');
        this.song=song;this.tempo=song.tempo;c.tempo.value=this.tempo;c['tempo-value'].value=this.tempo;
        c.seek.max=song.duration;c.seek.disabled=false;c.play.disabled=false;
        c.status.textContent='Klar til avspeling.';this.paint();
      } catch(error) { if(token===this.loadToken)c.status.textContent=error.message+' Prøv igjen ved å opne spelaren på nytt.'; }
    }

    secondsPerQuarter(){return 60/(this.tempo*this.song.beat_unit);}
    currentPosition(){return this.playing?Math.max(0,Math.min(this.song.duration,this.anchorBeat+(context.currentTime-this.anchorTime)/this.secondsPerQuarter())):this.position;}
    silence(){
      if(!context)return;
      for(const {source,gain} of this.nodes){
        try{gain.gain.cancelAndHoldAtTime(context.currentTime);gain.gain.setTargetAtTime(0,context.currentTime,.008);source.stop(context.currentTime+.04);}catch{}
      }
    }

    schedule(){
      this.silence();this.anchorBeat=this.position;this.anchorTime=context.currentTime+.035;
      for(const note of this.song.events){
        if(note.midi===null||note.start+note.duration<=this.position)continue;
        const sample=this.loadedSamples.get(nearest(note.midi)[0]);
        const start=this.anchorTime+Math.max(0,note.start-this.position)*this.secondsPerQuarter();
        const duration=(note.start+note.duration-Math.max(note.start,this.position))*this.secondsPerQuarter();
        const source=context.createBufferSource(),gain=context.createGain();
        source.buffer=sample.buffer;source.playbackRate.value=2**((note.midi-sample.key)/12);
        gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.65,start+Math.min(.008,duration/4));
        gain.gain.setValueAtTime(.65,start+duration);gain.gain.linearRampToValueAtTime(0,start+duration+.18);
        source.connect(gain);gain.connect(this.gain);
        const node={source,gain};this.nodes.add(node);
        source.onended=()=>{source.disconnect();gain.disconnect();this.nodes.delete(node);};
        source.start(start);source.stop(start+duration+.18);
      }
    }

    async play(){
      if(!this.song)return;
      const token=++this.playToken, c=this.controls;
      c.play.disabled=true;c.stop.disabled=false;c.status.textContent='Lastar pianolyd …';
      if(activePlayer&&activePlayer!==this)activePlayer.pause('På pause. Ein annan melodi er opna.');
      activePlayer=this;
      try{
        context??=new AudioContext();await context.resume();
        const keys=[...new Set(this.song.events.filter(n=>n.midi!==null).map(n=>nearest(n.midi)[0]))];
        const loaded=await Promise.all(keys.map(key=>piano(key)));
        if(token!==this.playToken)return;
        this.loadedSamples=new Map(loaded.map(sample=>[sample.key,sample]));
        if(!this.gain){this.gain=context.createGain();this.gain.connect(context.destination);}
        this.gain.gain.value=Number(c.volume.value)/100;
        if(this.position>=this.song.duration)this.position=0;
        this.playing=true;this.schedule();c.play.textContent='Pause';c.status.textContent='Spelar melodien.';this.paint();
      }catch{if(token===this.playToken)c.status.textContent='Pianolyden kunne ikkje starte. Prøv igjen.';}
      finally{if(token===this.playToken)c.play.disabled=false;}
    }

    paint(){
      if(!this.song)return;
      const c=this.controls, beat=this.currentPosition(),seconds=beat*this.secondsPerQuarter();
      c.seek.value=beat;c.seek.setAttribute('aria-valuetext',`${clock(seconds)} av ${clock(this.song.duration*this.secondsPerQuarter())}`);
      c.time.textContent=`${clock(seconds)} / ${clock(this.song.duration*this.secondsPerQuarter())}`;
      if(!this.playing)return;
      if(beat>=this.song.duration){
        if(c.repeat.checked){this.position=0;this.schedule();}
        else{this.stop('Melodien er ferdig.');return;}
      }
      this.frame=requestAnimationFrame(()=>this.paint());
    }
    pause(message='På pause.'){
      ++this.playToken;this.position=this.currentPosition();this.playing=false;this.silence();cancelAnimationFrame(this.frame);
      this.controls.play.disabled=!this.song;this.controls.play.textContent=this.position?'Hald fram':'Spel melodi';
      this.controls.status.textContent=message;this.paint();
    }
    stop(message='Klar til avspeling.'){
      this.pause(message);this.position=0;this.controls.play.textContent='Spel melodi';this.controls.stop.disabled=true;this.paint();
    }
  }

  function open(group, preferred, trigger){
    if(!dialog){
      dialog=document.createElement('dialog');dialog.className='note-dialog';dialog.setAttribute('aria-labelledby','note-dialog-title');
      dialog.innerHTML='<div class="note-dialog-top"><h2 id="note-dialog-title"></h2><button type="button" class="note-close" aria-label="Lukk notespelaren">Lukk</button></div><div class="note-player"></div>';
      document.body.append(dialog);modalPlayer=new Player(dialog.querySelector('.note-player'));
      dialog.querySelector('.note-close').addEventListener('click',()=>dialog.close());
      dialog.addEventListener('close',()=>{modalPlayer.stop();returnFocus?.focus();});
      dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();}});
    }
    returnFocus=trigger;dialog.querySelector('h2').textContent=group.title;
    modalPlayer.setGroup(group,preferred);dialog.showModal();dialog.querySelector('.note-close').focus();
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-melodi]');
    if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
    const group=register.groups.find(g=>g.id===link.dataset.melodi);
    if(group){event.preventDefault();open(group,null,link);}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&activePlayer)activePlayer.pause('På pause medan sida er i bakgrunnen.');});
  const host=document.querySelector('[data-note-song]');
  if(host){const group=register.groups.find(g=>g.id===host.dataset.noteSong);if(group)new Player(host).setGroup(group);}
})();
