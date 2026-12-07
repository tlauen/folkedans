/* Heile avspelinga brukar same pianospelar og klokke som notemarkøren. */
(async () => {
  const dataSource = document.currentScript?.dataset.source || 'vers.json?v=20261206-utsnitt';
  const status = document.getElementById('scan-status');
  try {
    const response = await fetch(new URL(dataSource, location.href));
    if (!response.ok) throw Error('Songen kunne ikkje hentast.');
    let data = await response.json();
    try {
      const api = window.FOLKEDANS_CONTENT_API || 'https://folkedans-redaksjon.vercel.app/api/';
      const override = await fetch(new URL('scansion?'+new URLSearchParams({side:location.pathname.replace(/index\.html$/,'')}),api),{credentials:'omit',signal:AbortSignal.timeout(2500)});
      if(override.ok){const approved=await override.json();if(approved?.id===data.id&&approved?.karaoke?.verses?.length)data=approved;}
    } catch {}
    // Rhythm and pitches come from the checked scansion; playback settings are editorial.
    const primary = data.tracks[0];
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    const apiRoot = window.DANSEMELODI_API || (local
      ? 'http://127.0.0.1:3000/api/melodies/'
      : 'https://folkedans-redaksjon.vercel.app/api/melodies/');
    try {
      const settingsResponse = await fetch(new URL(primary.id, apiRoot), {
        signal: AbortSignal.timeout(2500), cache: 'no-store', credentials: 'omit',
      });
      if (settingsResponse.ok) {
        const settings = await settingsResponse.json();
        if (Number.isInteger(settings.tempo) && settings.tempo >= 40 && settings.tempo <= 160
            && [1, 1.5, 3].includes(settings.beat_unit)) {
          primary.tempo = settings.tempo;
          primary.beat_unit = settings.beat_unit;
        }
      }
    } catch {} // Keep the checked playback settings when the editorial service is unavailable.

    const verses = data.karaoke.verses;
    const host = document.getElementById('scan-player');
    const lyrics = document.getElementById('scan-lyrics');
    const list = document.getElementById('scan-verses');
    const hint = document.createElement('p');
    hint.textContent = 'Trykk på eit ord eller ei staving for å spele derfrå.';
    list.before(hint);
    const cues = [], sections = [];
    let secondaryScore;
    let player, currentCue = null, currentVerse = -1, wasPlaying = false, followedLine = null;

    // Stack component strokes for one tone; side-by-side stacks are separate tones.
    function signsElement(signs, tuplets = []) {
      const row = document.createElement('span');
      row.className = 'scan-signs';
      if (tuplets.some(Boolean)) {
        row.classList.add('scan-tuplet');
        const count = document.createElement('span');
        count.className = 'scan-tuplet-count'; count.textContent = String(tuplets.find(Boolean) === 2 ? 2 : 3); row.append(count);
      }
      row.setAttribute('aria-hidden', 'true');
      for (const code of signs) {
        const stack = document.createElement('span');
        stack.className = 'scan-stack';
        stack.dataset.sign = code;
        for (const symbol of code) {
          const stroke = document.createElement('span');
          stroke.className = 'scan-stroke ' + ({'.':'scan-stroke-dot','|':'scan-stroke-eighth','-':'scan-stroke-quarter'}[symbol]);
          stack.append(stroke);
        }
        row.append(stack);
      }
      return row;
    }

    for (const verse of verses) {
      const section = document.createElement('li');
      section.className = 'scan-verse';
      section.id = `vers-${verse.number}`;
      section.dataset.verse = verse.number;
      const heading = document.createElement('div');
      heading.className = 'scan-verse-actions';
      const title = document.createElement('strong');
      title.className = 'scan-verse-number';
      title.textContent = String(verse.number);
      const variant = data.tracks.length > 1 ? data.tracks.find(t => t.id === verse.track_id).variant : '';
      section.setAttribute('aria-label', `Vers ${verse.number}` + (variant ? ` · ${variant}` : ''));
      if(variant){const label=document.createElement('small');label.textContent=variant;heading.append(label);}
      const start = document.createElement('button');
      start.type = 'button';
      start.className = 'scan-start';
      start.textContent = `Spel frå vers ${verse.number}`;
      start.setAttribute('aria-label', `Spel frå vers ${verse.number}`);
      start.disabled = true;
      start.addEventListener('click', () => {
        player.pause();
        player.position = verse.start;
        player.paint();
        player.play();
      });
      const report = document.createElement('button');
      report.type = 'button'; report.className = 'scan-report'; report.disabled = true;
      report.textContent = 'Gi tilbakemelding';
      report.setAttribute('aria-label', `Gi tilbakemelding om vers ${verse.number}`);
      report.addEventListener('click', () => {
        const beat = player.currentPosition();
        player.pause();
        if (verseAt(beat).number !== verse.number) player.position = verse.start;
        player.paint();
        player.rating = null; player.vote('wrong');
        const form = host.querySelector('[data-note=feedback]');
        form.closest('details').open = true;
        form.querySelector('textarea').focus({preventScroll: true});
        const top = host.querySelector('.note-controls').getBoundingClientRect().height + 24;
        window.scrollBy({top: form.closest('details').getBoundingClientRect().top - top, behavior: 'instant'});
      });
      heading.append(start, report);
      const displayLines = verse.lines.flatMap(line => {
        if(data.id !== 'roland-og-magnus-kongjen' || !line.chorus) return [line];
        const groups=[[]];
        for(let i=0;i<line.tokens.length;i++) {
          const token=line.tokens[i], word=token.text?.toLowerCase();
          if(groups.at(-1).length && (word==='med' || word==='blås' || (word==='i' && line.tokens[i+1]?.text?.startsWith('Ron')))) groups.push([]);
          groups.at(-1).push(token);
        }
        return groups.map((tokens,index)=>({...line,tokens,chorus:index===0,refrain:true}));
      });
      let firstLine = true;
      for (const line of displayLines) {
        const repeatedRefrain = verse !== verses[0] && (line.refrain || line.chorus);
        if (line.chorus) {
          const label = document.createElement('p');
          label.className = 'scan-chorus-label';
          label.hidden = Boolean(repeatedRefrain);
          label.textContent = 'Omkvede';
          section.append(label);
        }
        const paragraph = document.createElement('p');
        paragraph.className = 'scan-line';
        // Keep the timing cues and audio intact, but display the refrain only once.
        paragraph.hidden = Boolean(repeatedRefrain);
        if(firstLine){paragraph.append(title);firstLine=false;}
        for (const token of line.tokens) {
          if (token.kind === 'bar') {
            const bar = document.createElement('span');
            bar.className = 'scan-bar';
            bar.textContent = '/';
            bar.setAttribute('aria-hidden', 'true');
            paragraph.append(bar);
            continue;
          }
          const span = document.createElement(token.kind === 'syllable' ? 'button' : 'span');
          if (token.kind === 'syllable') {
            span.type = 'button';
            span.disabled = true;
            span.setAttribute('title', `Spel frå «${token.text.replace(/-$/, '')}» i vers ${verse.number}`);
            span.addEventListener('click', () => {
              player.seekTo(token.start);
              player.element.focus({preventScroll: true});
              if (!player.playing) player.play();
            });
          }
          span.className = 'scan-syllable' + (token.kind === 'pause' ? ' scan-pause' : '');
          span.dataset.start = token.start;
          span.dataset.end = token.end;
          span.append(signsElement(token.signs, token.tuplets));
          const word = document.createElement('span');
          word.textContent = token.text === null ? '–' : token.text.replace(/-$/, '');
          span.append(word);
          paragraph.append(span);
          if (!token.text?.endsWith('-')) paragraph.append(document.createTextNode(' '));
          cues.push({...token, span, paragraph, verse: verse.number});
        }
        section.append(paragraph);
      }
      section.append(heading);
      const source = document.createElement('details');
      source.className = 'scan-source';
      const summary = document.createElement('summary');
      summary.textContent = 'Jamfør med skanderinga i boka';
      source.append(summary);
      if (verse.source_crops?.length) {
        for (const part of verse.source_crops) {
          const [width, height] = part.size;
          const [left, top, right, bottom] = part.crop;
          const cropWidth = right - left, cropHeight = bottom - top;
          if (![width, height, left, top, right, bottom].every(Number.isFinite)
              || left < 0 || top < 0 || right > width || bottom > height
              || cropWidth <= 0 || cropHeight <= 0) throw Error('Ugyldig kjeldeutsnitt.');
          if (part.note || part.part) {
            const note = document.createElement('p');
            note.className = 'scan-source-note';
            note.textContent = part.note || part.part;
            source.append(note);
          }
          const frame = document.createElement('div');
          frame.className = 'scan-source-crop';
          frame.style.aspectRatio = `${cropWidth} / ${cropHeight}`;
          const image = document.createElement('img');
          image.src = part.source;
          image.alt = `Kjeldeutsnitt til vers ${verse.number}, frå songdansboka side ${part.page}.`;
          image.loading = 'lazy';
          image.width = width;
          image.height = height;
          // Display the original pixels through a responsive window. The source
          // stays intact and shared page images are downloaded only once.
          image.style.width = `${width / cropWidth * 100}%`;
          image.style.height = `${height / cropHeight * 100}%`;
          image.style.left = `${-left / cropWidth * 100}%`;
          image.style.top = `${-top / cropHeight * 100}%`;
          frame.append(image);
          source.append(frame);
          const original = document.createElement('a');
          original.href = part.full_source || part.source;
          original.textContent = `Opne heile kjeldesida (s. ${part.page})`;
          source.append(original);
        }
      } else {
        // Compatibility with old data cached before per-verse crops were added.
        const image = document.createElement('img');
        image.src = verse.source_image || new URL(`vers-${verse.number}-kjelde.jpg`, location.href).href;
        image.alt = `Skandering av vers ${verse.number}, frå songdansboka side ${verse.printed_page || 126}.`;
        image.loading = 'lazy';
        source.append(image);
      }
      section.append(source);
      list.append(section);
      sections.push(section);
    }
    cues.sort((a,b) => a.start - b.start);

    const parsed = data.tracks.map(track => window.folkedansNotar.readMusicXml(track.preview_xml, track.tempo, track.beat_unit).song);
    function performance(firstVerse) {
      const silentPickup = host.querySelector('[data-note="pickup"]').value === "silence";
      const events = data.karaoke.events || parsed.flatMap((song, index) => song.events.map(event => ({
        ...event, start: verses[index].start + event.start,
        optional_pickup: verses[index].optional_pickup && event.start === 0,
      })));
      return {...firstVerse, duration: data.karaoke.duration,
        events: events.map(event => ({...event, midi: silentPickup && event.optional_pickup ? null : event.midi}))};
    }
    function scoreBeat(verse, beat) {
      let shift = 0;
      const changes = [...(verse.score_extensions || [])].sort((a, b) => a.start - b.start);
      for (const change of changes) {
        const start = change.start + shift;
        const end = change.end + shift + change.extra;
        if (beat < start) return beat - shift;
        if (beat < end) {
          const fraction = (beat - start) / (end - start);
          return change.start + fraction * (change.end - change.start);
        }
        shift += change.extra;
      }
      return beat - shift;
    }
    function playbackBeat(verse, beat) {
      let shift = 0;
      const changes = [...(verse.score_extensions || [])].sort((a, b) => a.start - b.start);
      for (const change of changes) {
        if (beat < change.start) break;
        if (beat < change.end) {
          const fraction = (beat - change.start) / (change.end - change.start);
          return change.start + shift + fraction * (change.end - change.start + change.extra);
        }
        shift += change.extra;
      }
      return beat + shift;
    }
    function verseAt(beat) {
      let index = 0;
      while (index + 1 < verses.length && verses[index + 1].start <= beat) index++;
      return verses[index];
    }

    const followLabel = document.createElement('label');
    followLabel.className = 'note-repeat';
    const follow = document.createElement('input');
    follow.type = 'checkbox';
    follow.id = 'scan-follow';
    follow.checked = true;
    followLabel.append(follow, document.createTextNode(' Følg teksten'));
    const progress = document.createElement('p');
    progress.className = 'scan-current';
    progress.setAttribute('role', 'status');
    progress.setAttribute('aria-live', 'polite');

    function position({beat, playing}) {
      const started = playing && !wasPlaying;
      wasPlaying = playing;
      let verseIndex = 0;
      while (verseIndex + 1 < verses.length && verses[verseIndex + 1].start <= beat) verseIndex++;
      const verse = verses[verseIndex];
      if (secondaryScore) secondaryScore.paint(verse.track_id === data.tracks[1].id ? beat - verse.start : parsed[1].duration);
      if (verseIndex !== currentVerse) {
        sections[currentVerse]?.classList.remove('is-current-verse');
        currentVerse = verseIndex;
        sections[currentVerse].classList.add('is-current-verse');
        progress.textContent = `Vers ${verse.number} av ${verses.at(-1).number}`;
      }
      let low = 0, high = cues.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (cues[middle].start <= beat + 1e-6) low = middle + 1;
        else high = middle;
      }
      const candidate = cues[low - 1];
      const next = candidate && candidate.end > beat + 1e-6 && candidate.kind === 'syllable' && !candidate.paragraph.hidden ? candidate : null;
      if (next !== currentCue) {
        currentCue?.span.classList.remove('is-singing');
        currentCue?.span.removeAttribute('aria-current');
        currentCue = next;
        next?.span.classList.add('is-singing');
        next?.span.setAttribute('aria-current', 'true');
      }
      if (!next) return;
      if (playing && follow.checked && (started || followedLine !== next.paragraph)) {
        followedLine = next.paragraph;
        const top = host.querySelector('.note-controls').getBoundingClientRect().height + 24;
        const box = next.paragraph.getBoundingClientRect();
        if (box.top < top || box.bottom > innerHeight - 40) {
          window.scrollBy({top: box.top - top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
        }
      }
    }

    player = window.danseMelodiPlayer.mount(host, {...data, tracks: [data.tracks[0]]}, undefined, {
      feedbackContext: beat => {
        const verse = verseAt(beat);
        const track = data.tracks.find(t => t.id === verse.track_id) || data.tracks[0];
        return {...track.feedback_base, beat: 0,
          scansion: {...data.feedback, verse: verse.number, beat}};
      },
      feedbackPositionLabel: beat => {
        const verse = verseAt(beat);
        return `Gjeld vers ${verse.number}, ved ${(beat - verse.start).toFixed(2)} firedelsslag i verset.`;
      },
      playLabel: 'Spel heile songen',
      finishedMessage: 'Songen er ferdig.',
      performance,
      playbackPosition: beat => {
        const current = verseAt(player.currentPosition());
        const verse = !current.track_id || current.track_id === data.tracks[0].id ? current : verses[0];
        return verse.start + playbackBeat(verse, beat);
      },
      scorePosition: beat => {
        const verse = verseAt(beat);
        return verse.track_id && verse.track_id !== data.tracks[0].id ? parsed[0].duration : scoreBeat(verse, beat - verse.start);
      },
      onPosition: position,
      onReady: async () => {
        if (data.karaoke.events && data.tracks.length > 1) {
          try {
            const second = data.tracks[1];
            const section = document.createElement('section');
            section.className = 'scan-secondary-score';
            const heading = document.createElement('h2'); heading.className = 'scan-notation-title'; heading.textContent = `Notar – ${second.variant}`;
            const notation = document.createElement('div'); notation.className = 'note-notation';
            const download = host.querySelector('[data-note=musicxml]').cloneNode(true);
            download.removeAttribute('data-note');
            download.href = new URL(second.musicxml, window.danseMelodiar.root); download.download = `${second.id}.musicxml`;
            download.querySelector('span').textContent = `Last ned MusicXML (${second.variant})`;
            const original = document.createElement('details'); original.className = 'scan-source';
            const summary = document.createElement('summary'); summary.textContent = 'Vis notebiletet frå boka'; original.append(summary);
            for (const path of second.score_images || []) { const image = document.createElement('img'); image.src = new URL(path, window.danseMelodiar.root); image.alt = `Notar til ${data.title}, ${second.variant}, frå boka.`; original.append(image); }
            section.append(heading, notation, download, original);
            host.querySelector('.note-original').after(section);
            secondaryScore = await window.folkedansNotar.createScore(notation, second.preview_xml, window.danseMelodiar.root, {bookSystemStarts: second.book_system_starts, onSeek: beat => {
              const current = verseAt(player.currentPosition());
              const verse = current.track_id === second.id ? current : verses.find(v => v.track_id === second.id);
              if (verse) { player.seekTo(verse.start + beat); player.element.focus({preventScroll: true}); if (!player.playing) player.play(); }
            }});
            secondaryScore.paint(parsed[1].duration);
          } catch (error) { status.textContent = error.message; return; }
        }
        for (const button of host.querySelectorAll('.scan-start, .scan-report, button.scan-syllable')) button.disabled = false;
        status.textContent = ''; host.dataset.ready = 'true';
      },
    });
    window.scanPlayer = player;
    window.scanKaraoke = {verses, cues, feedback:data.feedback};
    host.querySelector('.note-controls').append(followLabel, progress);
    if(data.editorial){const note=document.createElement('p');note.className='note-credit';note.textContent='Redaksjonelt retta skandering. Jamfør med kjeldeutsnittet ved kvart vers.';host.querySelector('.note-source').after(note);}
    host.querySelector('[data-note=source]').textContent = data.source_description || 'Norske folkedansar: songdansar (1985), side 120 og 126.';
    const scoreTitle = document.createElement('h2');
    scoreTitle.className = 'scan-notation-title';
    scoreTitle.textContent = data.karaoke.events && data.tracks.length > 1 ? `Notar – ${data.tracks[0].variant}` : 'Notar til første vers';
    host.querySelector('.note-score').before(scoreTitle);
    host.querySelector('.note-original summary').textContent = 'Vis notebiletet frå boka';
    host.querySelector('[data-note=musicxml] span').textContent = 'Last ned MusicXML (første vers)';
    host.append(lyrics);
  } catch (error) { status.textContent = error.message; }
})();
