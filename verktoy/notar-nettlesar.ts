import { readMusicXml } from "../redaksjon/lib/musicxml";

declare global {
  interface Window {
    folkedansNotar: any;
    opensheetmusicdisplay: any;
  }
}
let library: Promise<void> | undefined;
function loadLibrary(root: URL) {
  return (library ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL("skript/vendor/osmd.min.js", root).href;
    script.onload = () => resolve();
    script.onerror = () => {
      library = undefined;
      script.remove();
      reject(Error("Notane kunne ikkje teiknast."));
    };
    document.head.append(script);
  }));
}
// This only changes the local performance, after the player has verified the optional pickup.
function withSilentPickup(xml: string) {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  const first = document.getElementsByTagName("measure")[0];
  for (const note of Array.from(first.getElementsByTagName("note"))) {
    const pitch = note.getElementsByTagName("pitch")[0];
    if (pitch) note.replaceChild(document.createElement("rest"), pitch);
  }
  return new XMLSerializer().serializeToString(document);
}
async function createScore(
  element: HTMLElement,
  xml: string,
  root: URL,
  options: { bookSystemStarts?: number[]; onSeek?: (beat: number) => void } = {},
) {
  await loadLibrary(root);
  // Use our validated repeat order, including repeat counts from uploaded files.
  // The engraving library's own repeat iterator does not honor every repeat count.
  const playback = readMusicXml(xml).song;
  const writtenStarts = new Map<number, number>();
  let writtenDuration = 0;
  for (const measure of playback.measures) {
    if (writtenStarts.has(measure.source_measure)) continue;
    writtenStarts.set(measure.source_measure, writtenDuration);
    writtenDuration += measure.duration;
  }
  const osmd = new window.opensheetmusicdisplay.OpenSheetMusicDisplay(element, {
    backend: "svg",
    autoResize: false,
    autoBeam: true,
    newSystemFromXML: true,
    newSystemFromNewPageInXML: true,
    drawingParameters: "compacttight",
    drawTitle: false,
    drawSubtitle: false,
    drawComposer: false,
    drawLyricist: false,
    drawPartNames: false,
    followCursor: false,
    cursorsOptions: [{ type: 1, color: "#197348", alpha: 0.85, follow: false }],
  });
  osmd.setLogLevel("error");
  // Index each written note once; playback repeats use our validated timeline.
  osmd.EngravingRules.CursorIgnoreRepetitions = true;
  // Book breaks belong to the checked source layout, not to the public melody revision.
  // Editors' own MusicXML breaks are preserved by readMusicXml when a score is replaced.
  if (options.bookSystemStarts?.length) {
    const document = new DOMParser().parseFromString(xml, "application/xml");
    const starts = new Set(options.bookSystemStarts.map(String));
    for (const measure of Array.from(
      document.getElementsByTagName("measure"),
    )) {
      if (!starts.has(measure.getAttribute("number") || "")) continue;
      const print = document.createElement("print");
      print.setAttribute("new-system", "yes");
      measure.insertBefore(print, measure.firstChild);
    }
    xml = new XMLSerializer().serializeToString(document);
  }
  await osmd.load(xml);
  osmd.zoom = 0.85;
  osmd.EngravingRules.MinimumDistanceBetweenSystems = 2;
  osmd.EngravingRules.MinSkyBottomDistBetweenSystems = 1;
  let highlighted: any[] = [];
  const marker = document.createElement("div");
  marker.className = "note-position-marker";
  marker.setAttribute("aria-hidden", "true");
  marker.hidden = true;
  // Inline styling also covers score views outside the main player stylesheet.
  Object.assign(marker.style, {
    position: "absolute", pointerEvents: "none", boxSizing: "border-box",
    background: "rgb(139 0 0 / 12%)", border: "2px solid #8b0000",
    borderLeftWidth: "4px", borderRadius: "4px", zIndex: "2",
    boxShadow: "0 0 0 2px rgb(255 255 255 / 85%)",
  });
  element.style.position = "relative";
  function placeMarker() {
    const bounds = highlighted.map(note => note.getSVGGElement()?.getBoundingClientRect())
      .filter(rect => rect && rect.width > 0 && rect.height > 0);
    marker.hidden = !bounds.length;
    if (!bounds.length) return;
    const host = element.getBoundingClientRect();
    const left = Math.min(...bounds.map(rect => rect.left));
    const right = Math.max(...bounds.map(rect => rect.right));
    const top = Math.min(...bounds.map(rect => rect.top));
    const bottom = Math.max(...bounds.map(rect => rect.bottom));
    Object.assign(marker.style, {
      left: `${Math.max(0, left - host.left - 6)}px`,
      top: `${Math.max(0, top - host.top - 8)}px`,
      width: `${Math.max(24, right - left + 12)}px`,
      height: `${Math.max(48, bottom - top + 16)}px`,
    });
  }
  const coloring = {
    applyToBeams: false,
    applyToFlag: true,
    applyToLedgerLines: false,
    applyToLyrics: true,
    applyToModifiers: false,
    applyToNoteheads: true,
    applyToSlurs: false,
    applyToStem: true,
    applyToTies: false,
  };
  function clearHighlight() {
    for (const note of highlighted) {
      note.setColor("#000000", coloring);
      note.getSVGGElement()?.removeAttribute("data-current-note");
    }
    highlighted = [];
    marker.hidden = true;
  }
  let destroyed = false,
    currentIndex = -1,
    position = 0,
    width = 0;
  const times: number[] = [];
  const printedNotes: any[][] = [];
  function render() {
    if (destroyed || element.clientWidth < 100) return;
    clearHighlight();
    osmd.render();
    element.append(marker);
    // OSMD still skips alternate endings when CursorIgnoreRepetitions is set.
    // Temporarily remove iterator instructions after engraving, keeping the
    // printed repeat signs and brackets intact for the next render.
    const instructions: { target: any[]; saved: any[] }[] = [];
    for (const measure of osmd.Sheet.SourceMeasures) {
      for (const target of [measure.FirstRepetitionInstructions, measure.LastRepetitionInstructions]) {
        instructions.push({ target, saved: target.splice(0) });
      }
    }
    osmd.cursor.reset();
    times.length = 0;
    printedNotes.length = 0;
    const seen = new Set<number>();
    let steps = 0;
    while (!osmd.cursor.Iterator.EndReached && steps++ <= 20000) {
      const time = osmd.cursor.Iterator.CurrentSourceTimestamp.RealValue * 4;
      if (!seen.has(time)) {
        seen.add(time);
        times.push(time);
        printedNotes.push(osmd.cursor.GNotesUnderCursor());
      }
      osmd.cursor.next();
    }
    for (const { target, saved } of instructions) target.push(...saved);
    if (options.onSeek) times.forEach((time, index) => {
      for (const note of printedNotes[index]) {
        const group = note.getSVGGElement();
        if (!group) continue;
        group.style.cursor = "pointer";
        group.setAttribute("data-note-start", String(time));
        group.onclick = () => {
          // Choose the repeat occurrence nearest the current playback position.
          const candidates = playback.measures.flatMap(measure => {
            const start = writtenStarts.get(measure.source_measure)!;
            return time >= start - 1e-6 && time < start + measure.duration - 1e-6
              ? [measure.start + time - start] : [];
          });
          const beat = candidates.sort((a, b) => Math.abs(a - position) - Math.abs(b - position))[0];
          if (beat !== undefined) options.onSeek!(beat);
        };
      }
    });
    osmd.cursor.hide();
    currentIndex = -1;
    paint(position);
  }
  function paint(beat: number) {
    position = beat;
    if (destroyed || !times.length) return;
    let measureIndex = 0;
    while (measureIndex + 1 < playback.measures.length &&
      playback.measures[measureIndex + 1].start <= beat + 1e-6) measureIndex++;
    const measure = playback.measures[measureIndex];
    const writtenStart = writtenStarts.get(measure.source_measure)!;
    const sourceBeat = writtenStart + beat - measure.start;
    let index = 0;
    while (index + 1 < times.length && times[index + 1] <= sourceBeat + 1e-6) index++;
    element.dataset.beat = String(measure.start + times[index] - writtenStart);
    element.dataset.noteIndex = String(index);
    if (index === currentIndex) return;
    currentIndex = index;
    clearHighlight();
    highlighted = printedNotes[index];
    for (const note of highlighted) {
      note.setColor("#8b0000", coloring);
      note.getSVGGElement()?.setAttribute("data-current-note", "true");
    }
    placeMarker();
  }

  render();
  const observer = new ResizeObserver(() => {
    if (element.clientWidth !== width) {
      width = element.clientWidth;
      render();
    }
  });
  observer.observe(element);
  return {
    paint,
    destroy() {
      destroyed = true;
      observer.disconnect();
      clearHighlight();
      osmd.clear();
      element.replaceChildren();
    },
  };
}
window.folkedansNotar = { readMusicXml, withSilentPickup, createScore };
