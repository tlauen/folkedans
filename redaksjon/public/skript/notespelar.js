/* Pianospelar for kontrollerte, statiske avskrifter. Ingen PDF-/notetolking i nettlesaren. */
(() => {
  "use strict";
  const register = window.danseMelodiar;
  if (!register) return;
  const sampleNotes = [
    [57, "A3"],
    [60, "C4"],
    [63, "Ds4"],
    [66, "Fs4"],
    [69, "A4"],
    [72, "C5"],
    [75, "Ds5"],
    [78, "Fs5"],
    [81, "A5"],
  ];
  const violinNotes = [[55,"G3"],[57,"A3"],[60,"C4"],[64,"E4"],[67,"G4"],[69,"A4"],[72,"C5"],[76,"E5"],[79,"G5"],[81,"A5"],[84,"C6"]];
  let context, activePlayer, dialog, modalPlayer, returnFocus;
  const samples = new Map();
  let notationLibrary,
    playerNumber = 0;
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const apiRoot =
    window.DANSEMELODI_API ||
    (local
      ? "http://127.0.0.1:3000/api/melodies/"
      : "https://folkedans-redaksjon.vercel.app/api/melodies/");
  function notation() {
    if (window.folkedansNotar) return Promise.resolve(window.folkedansNotar);
    return (notationLibrary ??= new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL("skript/notar.js?v=20261206-1", register.root);
      script.onload = () => resolve(window.folkedansNotar);
      script.onerror = () => {
        notationLibrary = null;
        script.remove();
        reject(Error("Notane kunne ikkje lastast."));
      };
      document.head.append(script);
    }));
  }
  const nearest = (midi, instrument = "piano") =>
    (instrument === "violin" ? violinNotes : sampleNotes).reduce((a, b) =>
      Math.abs(a[0] - midi) <= Math.abs(b[0] - midi) ? a : b,
    );
  const clock = (seconds) =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

  async function instrumentSample(midi, instrument) {
    const [key, file] = nearest(midi, instrument);
    const cacheKey = instrument + ":" + key;
    if (!samples.has(cacheKey)) {
      const request = fetch(new URL(`melodi/${instrument === "violin" ? "fele" : "piano"}/${file}.${instrument === "violin" ? "wav" : "mp3"}`, register.root))
        .then((response) => {
          if (!response.ok) throw Error("Pianolyden kunne ikkje hentast.");
          return response.arrayBuffer();
        })
        .then((buffer) => context.decodeAudioData(buffer))
        .catch((error) => {
          samples.delete(cacheKey);
          throw error;
        });
      samples.set(cacheKey, request);
    }
    return { key, buffer: await samples.get(cacheKey) };
  }

  class Player {
    constructor(element, options = {}) {
      this.element = element;
      element.notePlayer = this;
      this.options = options;
      this.number = ++playerNumber;
      this.nodes = new Set();
      this.position = 0;
      this.playing = false;
      this.loadToken = 0;
      this.playToken = 0;
      element.innerHTML = `
        <a class="note-whole-song" data-note="karaoke" hidden>Spel heile songen med skandering</a>
        <div class="note-variant"><label>Melodi <select data-note="variant"></select></label></div>
        <p class="note-source"><span data-note="source"></span> <a data-note="book" target="_blank" rel="noopener">Kjelde hos Nasjonalbiblioteket</a></p>
        <p class="note-comment" data-note="comment"></p>
        <label class="note-instrument">Instrument<select data-note="instrument"><option value="piano">Piano</option><option value="violin">Fele</option></select></label>
        <div class="note-controls">
          <div class="note-transport" role="group" aria-label="Avspeling">
            <button type="button" class="note-play" data-note="play" disabled>Spel melodi</button>
            <button type="button" data-note="stop" disabled>Stopp</button>
          </div>
          <div class="note-tempo">
            <label>Tempo <input aria-label="Tempo i slag per minutt" type="number" data-note="tempo-value" min="40" max="160" step="1" value="80"> slag/min</label>
            <input hidden type="range" data-note="tempo" aria-label="Tempo i slag per minutt" min="40" max="160" step="1" value="80">
            <small data-note="tempo-unit"></small>
          </div>
          <label class="note-pickup" data-note="pickup-label" hidden>Valfri opptakt
            <select data-note="pickup" disabled><option value="note">Spel note</option><option value="silence" selected>Stille opptakt</option></select>
          </label>
          <label class="note-repeat" data-note="early-tempo-label" hidden><input type="checkbox" data-note="early-tempo"> Skift tempo éin takt før</label>
          <label class="note-repeat"><input type="checkbox" data-note="repeat"> Gjenta</label>
        </div>
        <section class="note-feedback-summary" data-note="summary" aria-label="Røyster og tempoforslag">
          <p data-note="summary-status">Hentar røystetal …</p>
          <div data-note="summary-body" hidden>
            <p data-note="summary-up"></p>
            <p data-note="summary-down"></p>
            <p data-note="summary-tempo"></p>
          </div>
        </section>
        <div class="note-adjustments">
        <label class="note-seek-label">Plass i melodien <span data-note="time">0:00</span>
          <input type="range" data-note="seek" min="0" max="1" value="0" step="0.125" disabled>
        </label>
        <label class="note-volume">Lydstyrke
          <input type="range" data-note="volume" min="0" max="100" value="65" step="5">
        </label>
        </div>
        <div class="note-keyboard-help">
          <p>Trykk på ein note for å spele derfrå.</p>
          <p class="note-keyboard-title">Med tastaturet i spelaren</p>
          <ul class="note-shortcuts">
            <li><kbd>Mellomrom</kbd><span>Spel eller ta pause</span></li>
            <li><span><kbd aria-label="Pil venstre">←</kbd> <kbd aria-label="Pil høgre">→</kbd></span><span>Førre eller neste note</span></li>
            <li><span><kbd>Home</kbd> <kbd>End</kbd></span><span>Starten eller slutten</span></li>
          </ul>
        </div>
        <p class="note-phrase" data-note="phrase" hidden></p>
        <p class="note-status" role="status" data-note="status">Vel ein melodi.</p>
        <p class="note-score-status" data-note="score-status" role="status"></p>
        <div class="note-score" role="region" aria-label="Notar med framheving av gjeldande note"><div data-note="notation" class="note-notation"></div></div>
        <details class="note-original note-disclosure"><summary>Vis notebiletet frå boka</summary><div class="note-scores" data-note="scores"></div></details>
        <div class="note-resources"><a class="note-download" data-note="musicxml" download><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5"/></svg><span>Last ned MusicXML</span></a><a data-note="page">Opne eiga avspelingsside</a></div>
        <details class="note-feedback note-disclosure"><summary data-note="feedback-title">Gi tilbakemelding om melodi eller tempo</summary>
          <form data-note="feedback">
            <p data-note="feedback-intro">Hjelp oss å rette melodien og finne eit godt standardtempo.</p>
            <div class="note-votes" role="group" aria-label="Vurder avspelinga">
              <button type="button" data-note="right" aria-pressed="false">👍 Verkar rett</button>
              <button type="button" data-note="wrong" aria-pressed="false">👎 Eg høyrer ein feil her</button>
            </div>
            <p data-note="feedback-position"></p>
            <label class="note-repeat"><input type="checkbox" data-note="suggest-tempo"> Føreslå tempoet eg lyttar til: <span data-note="suggested-tempo">80</span> slag/min</label>
            <label>Kommentar <textarea data-note="feedback-comment" maxlength="2000" rows="3"></textarea></label>
            <p data-note="feedback-version">Tilbakemeldinga gjeld denne melodiversjonen og blir vurdert av redaksjonen.</p>
            <button type="submit" class="note-submit" data-note="send-feedback">Send tilbakemelding</button>
            <p data-note="feedback-status" role="status"></p>
          </form>
        </details>
        <p class="note-credit"><span data-note="generation">Notane er KI-genererte basert på den oppgjevne bokkjelda.</span> <span data-note="score-update" hidden></span></p>
        <p class="note-credit">Fele: <a href="https://github.com/sgossner/VSCO-2-CE">VSCO 2 CE</a>, CC0 1.0. Piano: <a href="https://github.com/Tonejs/audio/tree/master/salamander" target="_blank" rel="noopener">Salamander Grand Piano</a> av Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>`;
      this.controls = Object.fromEntries(
        [...element.querySelectorAll("[data-note]")].map((node) => [
          node.dataset.note,
          node,
        ]),
      );
      const c = this.controls;
      const toolbar = element.querySelector('.note-controls');
      const settings = document.createElement('details');
      settings.className = 'note-settings';
      settings.innerHTML = '<summary>Innstillingar</summary><div class="note-settings-body"></div>';
      const settingsBody = settings.lastElementChild;
      for (const node of [element.querySelector('.note-instrument'), ...toolbar.querySelectorAll(':scope > label'), element.querySelector('.note-volume'), element.querySelector('.note-keyboard-help')]) settingsBody.append(node);
      const seek = element.querySelector('.note-seek-label');
      toolbar.querySelector('.note-transport').after(seek);
      toolbar.append(settings);
      const tempo = toolbar.querySelector('.note-tempo');
      const label = tempo.querySelector('label');
      const number = c['tempo-value'];
      label.firstChild.textContent = 'Tempo ';
      label.lastChild.textContent = '';
      const steps = document.createElement('span');
      steps.className = 'note-tempo-steps';
      for (const step of [-5, -1, 0, 1, 5]) {
        if (!step) { steps.append(number); continue; }
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'note-tempo-step';
        button.textContent = step === -1 ? '−' : step === 1 ? '+' : step < 0 ? '−5' : '+5';
        button.setAttribute('aria-label', (step < 0 ? 'Senk' : 'Auk') + ' tempoet med ' + Math.abs(step));
        button.addEventListener('click', () => {
          c.tempo.value = Math.min(Number(number.max), Math.max(Number(number.min), this.tempo + step));
          c.tempo.dispatchEvent(new Event('input'));
        });
        steps.append(button);
      }
      label.append(steps);
      settingsBody.append(c['tempo-unit']);
      element.querySelector('.note-adjustments').remove();
      element.tabIndex = 0;
      element.addEventListener("keydown", event => {
        if (!this.song || event.altKey || event.ctrlKey || event.metaKey ||
            event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
        const space = event.key === " ";
        if (space && event.target.closest("button, a, summary")) return;
        if (![" ", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        if (space) {
          if (!event.repeat && !c.play.disabled) this.playing ? this.pause() : this.play();
          return;
        }
        const beat = this.currentPosition();
        const starts = [...new Set([0, ...this.song.events.map(note => note.start), this.song.duration])].sort((a, b) => a - b);
        const target = event.key === "Home" ? 0 : event.key === "End" ? this.song.duration
          : event.key === "ArrowLeft" ? (starts.filter(start => start < beat - 0.05).at(-1) ?? 0)
          : (starts.find(start => start > beat + 0.05) ?? this.song.duration);
        this.seekTo(target);
      });
      c.play.textContent = this.options.playLabel || "Spel melodi";
      if (this.options.feedbackContext) {
        c["feedback-title"].textContent = "Gi tilbakemelding om skanderinga";
        c.wrong.textContent = "👎 Eg ser eller høyrer ein feil";
        c["feedback-intro"].textContent = "Meld feil i tekst, rytme eller avspeling. Meldinga blir knytt til verset og staden du lyttar til.";
        c["feedback-version"].textContent = "Tilbakemeldinga gjeld denne skanderingsversjonen og blir vurdert av redaksjonen.";
      }
      c.play.addEventListener("click", () =>
        this.playing ? this.pause("På pause.") : this.play(),
      );
      c.stop.addEventListener("click", () => this.stop());
      c.instrument.addEventListener("change", () => { const resume = this.playing; this.pause("Instrumentet er endra."); this.instrument = c.instrument.value; if (resume) this.play(); });
      c.variant.addEventListener("change", () => this.load(c.variant.value));
      c.pickup.addEventListener("change", () => this.changePickup());
      c["early-tempo"].addEventListener("change", () => {
        this.position = this.currentPosition();
        this.earlyTempo = c["early-tempo"].checked;
        if (this.playing) this.schedule();
        this.paint();
      });
      c.tempo.addEventListener("input", () => {
        this.position = this.currentPosition();
        this.tempo = Number(c.tempo.value);
        c["tempo-value"].value = this.tempo;
        if (this.playing) this.schedule();
        this.paint();
      });
      c["tempo-value"].addEventListener("input", () => {
        if (!c["tempo-value"].value || !c["tempo-value"].checkValidity()) return;
        c.tempo.value = c["tempo-value"].value;
        c.tempo.dispatchEvent(new Event("input"));
      });
      c["tempo-value"].addEventListener("change", () => {
        c["tempo-value"].value = this.tempo;
      });
      c.seek.addEventListener("input", () => {
        this.seekTo(Number(c.seek.value));
      });
      c.right.addEventListener("click", () => this.vote("right"));
      c.wrong.addEventListener("click", () => this.vote("wrong"));
      c.feedback.addEventListener("submit", (event) => {
        event.preventDefault();
        this.sendFeedback();
      });
      c.volume.addEventListener("input", () => {
        if (this.gain)
          this.gain.gain.setTargetAtTime(
            Number(c.volume.value) / 100,
            context.currentTime,
            0.01,
          );
      });
    }

    seekTo(beat) {
      if (!this.song) return;
      this.position = Math.max(0, Math.min(this.song.duration, beat));
      if (this.playing) this.schedule();
      else this.controls.play.textContent = this.position ? "Hald fram" : (this.options.playLabel || "Spel melodi");
      this.controls.stop.disabled = false;
      this.paint();
    }

    playFromScore(beat) {
      this.seekTo(this.options.playbackPosition ? this.options.playbackPosition(beat) : beat);
      this.element.focus({ preventScroll: true });
      if (!this.playing) this.play();
    }

    setGroup(group, preferred) {
      this.stop();
      this.group = group;
      const c = this.controls;
      c.variant.replaceChildren();
      for (const track of group.tracks) {
        const option = document.createElement("option");
        option.value = track.id;
        option.textContent = track.variant || group.title;
        c.variant.append(option);
      }
      c.variant.closest(".note-variant").hidden = group.tracks.length === 1;
      c.source.textContent = group.preview
        ? "Prøvelytting av vald melodiversjon."
        : group.custom || group.aggregate ? group.source_title : `${group.source_title}, side ${group.table_page}.`;
      c.feedback.closest("details").hidden = Boolean(group.preview) && !this.options.feedbackContext;
      c.summary.hidden = Boolean(group.preview);
      c.karaoke.hidden = !group.karaoke_url || !this.element.closest("dialog");
      if (group.karaoke_url) c.karaoke.href = new URL(`melodi/${group.id}/#heile-songen`, register.root);
      c.page.hidden = Boolean(group.preview) || !this.element.closest("dialog");
      this.load(
        group.tracks.some((t) => t.id === preferred)
          ? preferred
          : group.tracks[0].id,
      );
    }

    async load(id) {
      this.stop();
      this.song = null;
      this.score?.destroy();
      this.score = null;
      const token = ++this.loadToken,
        c = this.controls;
      c.play.disabled = true;
      c.seek.disabled = true;
      c.variant.value = id;
      c.pickup.disabled = true;
      c["pickup-label"].hidden = true;
      c.status.textContent = "Hentar melodien …";
      c["score-status"].textContent = "Hentar notar …";
      c["feedback-status"].textContent = "";
      c["score-update"].hidden = true;
      c["score-update"].textContent = "";
      c["summary-status"].textContent = "Hentar røystetal …";
      c["summary-body"].hidden = true;
      c["feedback-comment"].value = "";
      c["suggest-tempo"].checked = false;
      this.rating = null;
      this.feedbackBeat = null;
      this.feedbackKey = null;
      c.right.setAttribute("aria-pressed", "false");
      c.wrong.setAttribute("aria-pressed", "false");
      c["feedback-position"].textContent = "";
      c["send-feedback"].disabled = true;
      const track = this.group.tracks.find((t) => t.id === id);
      this.instrument = "piano";
      c.instrument.value = this.instrument;
      const generation = track.generation;
      c.generation.textContent = track.contributor ? `Notefil frå ${track.contributor}, basert på den oppgjevne kjelda.` : "Notane er avskrivne frå den oppgjevne kjelda.";
      if (generation?.agent && /^\d{4}-\d{2}-\d{2}$/.test(generation.date) &&
          Number.isFinite(Date.parse(generation.date))) {
        const date = new Intl.DateTimeFormat("nn-NO", {
          day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Oslo",
        }).format(new Date(`${generation.date}T12:00:00Z`));
        c.generation.textContent = `Notane er KI-genererte ${date} av ${generation.agent}, basert på den oppgjevne bokkjelda.`;
      }
      c.book.hidden = !track.source_url;
      c.book.href = track.source_url || "#";
      c.comment.textContent = track.comment || "";
      c.phrase.hidden = true;
      c.phrase.textContent = "";
      c.scores.replaceChildren();
      c.page.href = new URL(
        `melodi/${this.group.id}/?melodi=${track.id}`,
        register.root,
      );
      c.musicxml.href = new URL(track.musicxml, register.root);
      c.musicxml.download = `${track.id}.musicxml`;
      c.scores.closest("details").hidden = !track.score_images?.length;
      c.scores.parentElement.hidden = !(track.score_images || []).length;
      for (const path of track.score_images || []) {
        const image = document.createElement("img");
        image.src = new URL(path, register.root);
        image.alt = `Notar og songtekst til ${this.group.title}, frå boka.`;
        image.loading = "lazy";
        c.scores.append(image);
      }
      try {
        const lib = await notation();
        let version;
        try {
          if (track.preview_xml) throw Error("Lokal prøvelytting");
          const meta = await fetch(new URL(track.id, apiRoot), {
            signal: AbortSignal.timeout(2500),
            cache: "no-store",
            credentials: "omit",
          });
          if (meta.ok) version = await meta.json();
        } catch {} // The checked-in score remains usable while the editorial service is unavailable.
        const xmlUrl = version?.xml_url
          ? new URL(version.xml_url, apiRoot)
          : new URL(track.musicxml, register.root);
        xmlUrl.searchParams.set("v", version?.revision || track.revision);
        const response = track.preview_xml ? null : await fetch(xmlUrl);
        if (response && !response.ok)
          throw Error("Notane kunne ikkje hentast.");
        const xml = track.preview_xml || (await response.text());
        const baseScore = lib.readMusicXml(
          xml,
          version?.tempo || track.tempo,
          version?.beat_unit || track.beat_unit,
        );
        // These static book scores preserve printed directions, grace notes and
        // line breaks. Uploaded revisions continue through normalisation.
        this.bookNotation = !!track.book_notation && (!version || version.content_hash === track.content_hash);
        this.optionalInnerNotes = this.bookNotation ? (track.optional_inner_notes || []) : [];
        this.hasInitialPickup = !!track.optional_pickup_duration;
        if (this.bookNotation) baseScore.xml = xml;
        if (token !== this.loadToken) return;
        const update = version?.score_update;
        if (update && typeof update.person === "string" && update.person.trim() &&
            typeof update.date === "string" && Number.isFinite(Date.parse(update.date))) {
          const date = new Intl.DateTimeFormat("nn-NO", {
            day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Oslo",
          }).format(new Date(update.date));
          c["score-update"].textContent = `Notane blei oppdaterte ${date} av ${update.person}.`;
          c["score-update"].hidden = false;
        }
        this.baseScore = baseScore;
        const firstMeasure = this.baseScore.song.measures[0];
        const expectedPickup = track.optional_pickup_duration || 0;
        // Only the documented optional bar can be muted. Do not guess from an incomplete bar.
        this.pickupDuration =
          expectedPickup > 0 &&
          Math.abs(firstMeasure.duration - expectedPickup) < 1e-6 &&
          !this.baseScore.song.events.some(
            (n) =>
              n.start < expectedPickup &&
              n.start + n.duration > expectedPickup + 1e-6,
          )
            ? expectedPickup
            : (this.optionalInnerNotes.length ? firstMeasure.duration - 1e-8 : 0);
        c["pickup-label"].hidden = !this.pickupDuration;
        const parsed = this.performanceScore(lib);
        const song = parsed.song;
        c["tempo-unit"].textContent = `Eitt slag er ${
          { 1: "ein firedelsnote", 1.5: "ein punktert firedelsnote", 3: "ein punktert halvnote" }[song.beat_unit] || `${song.beat_unit} firedelar`
        }.`;
        this.track = track;
        this.revision = version?.revision || track.revision;
        this.versionHash = version?.content_hash || track.content_hash;
        this.bookSystemStarts =
          this.group.preview || this.versionHash === track.content_hash
            ? track.book_system_starts || []
            : [];
        if (!this.group.preview) this.loadSummary(token);
        if (this.downloadUrl) URL.revokeObjectURL(this.downloadUrl);
        this.downloadUrl = track.preview_xml
          ? URL.createObjectURL(
              new Blob([xml], {
                type: "application/vnd.recordare.musicxml+xml",
              }),
            )
          : null;
        c.musicxml.href = this.downloadUrl || xmlUrl;
        c["send-feedback"].disabled = false;
        const scoreHost = document.createElement("div");
        c.notation.replaceChildren(scoreHost);
        const score = await lib.createScore(
          scoreHost,
          parsed.xml,
          register.root,
          { bookSystemStarts: this.bookSystemStarts, onSeek: beat => this.playFromScore(beat) },
        );
        if (token !== this.loadToken) {
          score.destroy();
          return;
        }
        this.score = score;
        c["score-status"].textContent = "";
        this.song = song;
        c["early-tempo-label"].hidden = !(song.tempo_changes || []).some(change => change.start > 0);
        this.tempo = song.tempo;
        c.tempo.value = this.tempo;
        c["tempo-value"].value = this.tempo;
        c.seek.max = song.duration;
        c.seek.disabled = false;
        c.play.disabled = false;
        c.pickup.disabled = !this.pickupDuration;
        c.status.textContent = "Klar til avspeling.";
        this.paint();
        this.options.onReady?.();
      } catch (error) {
        if (token === this.loadToken) {
          c.status.textContent =
            error.message + " Prøv igjen ved å opne spelaren på nytt.";
          c["score-status"].textContent = "";
        }
      }
    }

    performanceScore(lib) {
      if (this.bookNotation) {
        let xml = this.baseScore.xml;
        if (this.pickupDuration && this.controls.pickup.value === "silence") {
          if (this.hasInitialPickup) xml = lib.withSilentPickup(xml);
          const doc = new DOMParser().parseFromString(xml, "application/xml");
          const measures = doc.getElementsByTagName("measure");
          for (const [bar, index] of this.optionalInnerNotes) {
            const note = measures[bar + (this.hasInitialPickup ? 1 : 0)].getElementsByTagName("note")[index];
            const pitch = note.getElementsByTagName("pitch")[0];
            if (pitch) note.replaceChild(doc.createElement("rest"), pitch);
          }
          xml = new XMLSerializer().serializeToString(doc);
        }
        const parsed = {...lib.readMusicXml(xml, this.baseScore.song.tempo, this.baseScore.song.beat_unit), xml};
        return this.options.performance ? {...parsed, song:this.options.performance(parsed.song)} : parsed;
      }
      const parsed = this.pickupDuration && this.controls.pickup.value === "silence"
        ? lib.readMusicXml(
            lib.withSilentPickup(this.baseScore.xml),
            this.baseScore.song.tempo,
            this.baseScore.song.beat_unit,
          )
        : this.baseScore;
      return this.options.performance
        ? { ...parsed, song: this.options.performance(parsed.song) }
        : parsed;
    }

    async changePickup() {
      if (!this.baseScore || !this.pickupDuration) return;
      const c = this.controls,
        token = this.loadToken,
        wasPlaying = this.playing;
      this.pause();
      const resumeToken = this.playToken;
      c.play.disabled = true;
      c.pickup.disabled = true;
      c.status.textContent = "Oppdaterer opptakta …";
      try {
        const lib = await notation(),
          parsed = this.performanceScore(lib);
        if (token !== this.loadToken) return;
        this.score?.destroy();
        this.score = null;
        const host = document.createElement("div");
        c.notation.replaceChildren(host);
        const score = await lib.createScore(host, parsed.xml, register.root, {
          bookSystemStarts: this.bookSystemStarts, onSeek: beat => this.playFromScore(beat),
        });
        if (token !== this.loadToken) {
          score.destroy();
          return;
        }
        this.score = score;
        this.song = parsed.song;
        c.play.disabled = false;
        c.pickup.disabled = false;
        this.paint();
        if (wasPlaying && this.playToken === resumeToken) await this.play();
        else
          c.status.textContent = this.position
            ? "På pause."
            : "Klar til avspeling.";
      } catch (error) {
        if (token !== this.loadToken) return;
        c.pickup.disabled = false;
        c.status.textContent = error.message + " Prøv å velje opptakt på nytt.";
      }
    }

    async loadSummary(token = this.loadToken) {
      const id = this.track.id,
        revision = this.revision,
        c = this.controls;
      try {
        const url = new URL(`${id}/summary`, apiRoot);
        url.searchParams.set("revision", revision);
        const response = await fetch(url, {
          credentials: "omit",
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) throw Error("Røystetala kunne ikkje hentast.");
        const summary = await response.json();
        if (token !== this.loadToken) return;
        if (
          summary.id !== id ||
          summary.revision !== revision ||
          ![summary.up, summary.down, summary.tempo_count].every(
            (n) => Number.isSafeInteger(n) && n >= 0,
          ) ||
          !Array.isArray(summary.tempos) ||
          summary.tempos.some((n) => !Number.isInteger(n) || n < 40 || n > 160)
        )
          throw Error("Røystetala kunne ikkje lesast.");
        c["summary-up"].textContent = `👍 ${summary.up} har gitt tommel opp.`;
        c["summary-down"].textContent =
          `👎 ${summary.down} har gitt tommel ned.`;
        c["summary-tempo"].textContent =
          summary.tempos.length === 0
            ? "Ingen har føreslått tempo enno."
            : summary.tempos.length === 1
              ? `Tempoet flest har føreslått (${summary.tempo_count}), er ${summary.tempos[0]} slag/min.`
              : `Tempoa flest har føreslått (${summary.tempo_count} røyster kvar), er ${summary.tempos.slice(0, -1).join(", ") + " og " + summary.tempos.at(-1)} slag/min.`;
        c["summary-status"].textContent = "For denne melodiversjonen:";
        c["summary-body"].hidden = false;
      } catch {
        if (token !== this.loadToken) return;
        c["summary-status"].textContent =
          "Røystetala er ikkje tilgjengelege akkurat no.";
        c["summary-body"].hidden = true;
      }
    }

    vote(rating) {
      this.rating = this.rating === rating ? null : rating;
      this.feedbackBeat = this.currentPosition();
      const c = this.controls;
      c.right.setAttribute("aria-pressed", String(this.rating === "right"));
      c.wrong.setAttribute("aria-pressed", String(this.rating === "wrong"));
      c["feedback-position"].textContent =
        this.rating === "wrong"
          ? `Feilen er ved ${clock(this.feedbackBeat * this.secondsPerQuarter())}. Skriv gjerne kva du høyrer.`
          : "";
      if (this.options.feedbackPositionLabel)
        c["feedback-position"].textContent = this.options.feedbackPositionLabel(this.feedbackBeat);
      c["feedback-comment"].required = this.rating === "wrong";
      this.feedbackKey = null;
    }
    async sendFeedback() {
      const c = this.controls,
        token = this.loadToken;
      if (!this.song || (!this.rating && !c["suggest-tempo"].checked)) {
        c["feedback-status"].textContent =
          "Vel ei vurdering eller føreslå tempo.";
        return;
      }
      c["send-feedback"].disabled = true;
      c["feedback-status"].textContent = "Sender …";
      try {
        this.feedbackKey ??= crypto.randomUUID();
        const response = await fetch(new URL("feedback", apiRoot), {
          method: "POST",
          credentials: "omit",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            track_id: this.track.id,
            revision: this.revision,
            content_hash: this.versionHash,
            rating: this.rating,
            tempo: c["suggest-tempo"].checked ? this.tempo : null,
            beat: this.feedbackBeat ?? this.currentPosition(),
            comment: c["feedback-comment"].value,
            submission_id: this.feedbackKey,
            ...this.options.feedbackContext?.(this.feedbackBeat ?? this.currentPosition()),
          }),
          signal: AbortSignal.timeout(10000),
        });
        const result = await response.json();
        if (token !== this.loadToken) return;
        if (!response.ok)
          throw Error(result.error || "Tilbakemeldinga kunne ikkje lagrast.");
        c["feedback-status"].textContent =
          "Takk! Tilbakemeldinga er sendt til redaksjonen.";
        if (!this.options.feedbackContext) this.loadSummary(token);
      } catch (error) {
        if (token !== this.loadToken) return;
        c["feedback-status"].textContent =
          error.name === "TypeError"
            ? "Tilbakemeldingstenesta er ikkje tilgjengeleg. Prøv igjen seinare."
            : error.message;
        c["send-feedback"].disabled = false;
      }
    }

    destroy() {
      this.stop();
      ++this.loadToken;
      this.score?.destroy();
      if (this.downloadUrl) URL.revokeObjectURL(this.downloadUrl);
      this.element.replaceChildren();
    }
    secondsPerQuarter() {
      return 60 / (this.tempo * this.song.beat_unit);
    }
    // Shift playback only; written notes and metre keep their original positions.
    playbackTempoChanges() {
      return (this.song.tempo_changes || []).map(change => {
        if (!this.earlyTempo || change.start === 0) return change;
        const index = this.song.measures.findIndex(m => Math.abs(m.start - change.start) < 1e-6);
        return index > 0 ? {...change, start: this.song.measures[index - 1].start} : change;
      });
    }
    // Convert written quarter beats using the source's relative tempo changes.
    performanceTime(beat) {
      let previous = 0, factor = 1, total = 0;
      for (const change of this.playbackTempoChanges()) {
        if (change.start > beat) break;
        total += (change.start - previous) * factor;
        previous = change.start;
        const initial = this.song.tempo_changes?.find(c => c.start === 0)?.quarter_tempo || this.song.tempo * this.song.beat_unit;
        factor = initial / change.quarter_tempo;
      }
      return (total + (beat - previous) * factor) * this.secondsPerQuarter();
    }
    performanceBeat(seconds) {
      let low = 0, high = this.song.duration;
      for (let i = 0; i < 40; i++) {
        const middle = (low + high) / 2;
        if (this.performanceTime(middle) < seconds) low = middle;
        else high = middle;
      }
      return (low + high) / 2;
    }
    currentPosition() {
      return this.playing
        ? Math.max(
            0,
            Math.min(
              this.song.duration,
              this.performanceBeat(this.performanceTime(this.anchorBeat) + context.currentTime - this.anchorTime),
            ),
          )
        : this.position;
    }
    silence() {
      if (!context) return;
      for (const { source, gain } of this.nodes) {
        try {
          gain.gain.cancelAndHoldAtTime(context.currentTime);
          gain.gain.setTargetAtTime(0, context.currentTime, 0.008);
          source.stop(context.currentTime + 0.04);
        } catch {}
      }
    }

    schedule() {
      this.silence();
      this.anchorBeat = this.position;
      this.anchorTime = context.currentTime + 0.035;
      for (const note of this.song.events) {
        if (note.midi === null || note.start + note.duration <= this.position)
          continue;
        const sample = this.loadedSamples.get(nearest(note.midi, this.instrument)[0]);
        const start =
          this.anchorTime +
          Math.max(0, this.performanceTime(note.start) - this.performanceTime(this.position));
        const duration =
          this.performanceTime(note.start + note.duration) - this.performanceTime(Math.max(note.start, this.position));
        const source = context.createBufferSource(),
          gain = context.createGain();
        source.buffer = sample.buffer;
        if (this.instrument === "violin") { source.loop = true; source.loopStart = 1; source.loopEnd = 2.5; }
        source.playbackRate.value = 2 ** ((note.midi - sample.key) / 12);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(
          0.65,
          start + Math.min(this.instrument === "violin" ? 0.035 : 0.008, duration / 4),
        );
        gain.gain.setValueAtTime(0.65, start + duration);
        gain.gain.linearRampToValueAtTime(0, start + duration + 0.18);
        source.connect(gain);
        gain.connect(this.gain);
        const node = { source, gain };
        this.nodes.add(node);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          this.nodes.delete(node);
        };
        source.start(start);
        source.stop(start + duration + 0.18);
      }
    }

    async play() {
      if (!this.song) return;
      const token = ++this.playToken,
        c = this.controls;
      c.play.disabled = true;
      c.stop.disabled = false;
      c.status.textContent = this.instrument === "violin" ? "Lastar felelyd …" : "Lastar pianolyd …";
      if (activePlayer && activePlayer !== this)
        activePlayer.pause("På pause. Ein annan melodi er opna.");
      activePlayer = this;
      try {
        // Music playback should use the media volume, including with iOS silent mode.
        // Unsupported or restricted AudioSession implementations must not prevent playback.
        try {
          if (navigator.audioSession) navigator.audioSession.type = "playback";
        } catch {}
        context ??= new AudioContext();
        await context.resume();
        const keys = [
          ...new Set(
            this.song.events
              .filter((n) => n.midi !== null)
              .map((n) => nearest(n.midi, this.instrument)[0]),
          ),
        ];
        const loaded = await Promise.all(keys.map((key) => instrumentSample(key, this.instrument)));
        if (token !== this.playToken) return;
        this.loadedSamples = new Map(
          loaded.map((sample) => [sample.key, sample]),
        );
        if (!this.gain) {
          this.gain = context.createGain();
          this.gain.connect(context.destination);
        }
        this.gain.gain.value = Number(c.volume.value) / 100;
        if (this.position >= this.song.duration) this.position = 0;
        this.playing = true;
        this.schedule();
        c.play.textContent = "Pause";
        c.status.textContent = "Spelar melodien.";
        this.paint();
      } catch {
        if (token === this.playToken)
          c.status.textContent = "Instrumentlyden kunne ikkje starte. Prøv igjen.";
      } finally {
        if (token === this.playToken) c.play.disabled = false;
      }
    }

    paint() {
      cancelAnimationFrame(this.frame);
      if (!this.song) return;
      const c = this.controls,
        beat = this.currentPosition(),
        seconds = this.performanceTime(beat);
      c.phrase.hidden = true;
      this.score?.paint(this.options.scorePosition ? this.options.scorePosition(beat) : beat, this.playing);
      this.options.onPosition?.({ beat, playing: this.playing, duration: this.song.duration });
      c["suggested-tempo"].textContent = this.tempo;
      c.seek.value = beat;
      c.seek.setAttribute(
        "aria-valuetext",
        `${clock(seconds)} av ${clock(this.performanceTime(this.song.duration))}`,
      );
      c.time.textContent = `${clock(seconds)} / ${clock(this.performanceTime(this.song.duration))}`;
      if (!this.playing) return;
      if (beat >= this.song.duration - 1e-6) {
        if (c.repeat.checked) {
          this.position = 0;
          this.schedule();
        } else {
          this.stop(this.options.finishedMessage || "Melodien er ferdig.");
          return;
        }
      }
      this.frame = requestAnimationFrame(() => this.paint());
    }
    pause(message = "På pause.") {
      ++this.playToken;
      this.position = this.currentPosition();
      this.playing = false;
      this.silence();
      cancelAnimationFrame(this.frame);
      this.controls.play.disabled = !this.song;
      this.controls.play.textContent = this.position
        ? "Hald fram"
        : (this.options.playLabel || "Spel melodi");
      this.controls.status.textContent = message;
      this.paint();
    }
    stop(message = "Klar til avspeling.") {
      this.pause(message);
      this.position = 0;
      this.controls.play.textContent = this.options.playLabel || "Spel melodi";
      this.controls.stop.disabled = true;
      this.paint();
    }
  }

  function open(group, preferred, trigger) {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "note-dialog";
      dialog.setAttribute("aria-labelledby", "note-dialog-title");
      dialog.innerHTML =
        '<div class="note-dialog-top"><h2 id="note-dialog-title"></h2><button type="button" class="note-close" aria-label="Lukk notespelaren">Lukk</button></div><div class="note-player"></div>';
      document.body.append(dialog);
      modalPlayer = new Player(dialog.querySelector(".note-player"));
      dialog
        .querySelector(".note-close")
        .addEventListener("click", () => dialog.close());
      dialog.addEventListener("close", () => {
        modalPlayer.stop();
        returnFocus?.focus();
      });
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
          const b = dialog.getBoundingClientRect();
          if (
            event.clientX < b.left ||
            event.clientX > b.right ||
            event.clientY < b.top ||
            event.clientY > b.bottom
          )
            dialog.close();
        }
      });
    }
    returnFocus = trigger;
    dialog.querySelector("h2").textContent = group.title;
    modalPlayer.setGroup(group, preferred);
    dialog.showModal();
    dialog.querySelector(".note-close").focus();
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-melodi]");
    if (
      !link ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    const group = register.groups.find((g) => g.id === link.dataset.melodi);
    if (group) {
      event.preventDefault();
      open(group, null, link);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && activePlayer)
      activePlayer.pause("På pause medan sida er i bakgrunnen.");
  });
  window.danseMelodiPlayer = {
    mount(element, group, preferred, options) {
      const player = new Player(element, options);
      player.setGroup(group, preferred);
      return player;
    },
  };
  const host = document.querySelector("[data-note-song]");
  if (host) {
    const group = register.groups.find((g) => g.id === host.dataset.noteSong);
    if (group)
      new Player(host).setGroup(
        group,
        new URLSearchParams(location.search).get("melodi"),
      );
  }
})();
