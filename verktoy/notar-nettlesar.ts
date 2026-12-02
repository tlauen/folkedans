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
  options: { bookSystemStarts?: number[] } = {},
) {
  await loadLibrary(root);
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
  }
  let destroyed = false,
    currentIndex = -1,
    position = 0,
    width = 0;
  const times: number[] = [];
  function render() {
    if (destroyed || element.clientWidth < 100) return;
    clearHighlight();
    osmd.render();
    osmd.cursor.reset();
    times.length = 0;
    const iterator = osmd.cursor.Iterator.clone();
    while (!iterator.EndReached && times.length <= 10000) {
      times.push(iterator.CurrentSourceTimestamp.RealValue * 4);
      iterator.moveToNext();
    }
    currentIndex = -1;
    paint(position);
  }
  function paint(beat: number) {
    position = beat;
    if (destroyed || !times.length) return;
    let index = 0;
    while (index + 1 < times.length && times[index + 1] <= beat + 1e-6) index++;
    if (index === currentIndex) return;
    if (index < currentIndex || currentIndex < 0) {
      osmd.cursor.reset();
      currentIndex = 0;
    }
    while (currentIndex < index) {
      osmd.cursor.next();
      currentIndex++;
    }
    clearHighlight();
    // Keep OSMD's iterator for timing, but mark the actual notes instead of its line.
    osmd.cursor.hide();
    highlighted = osmd.cursor.GNotesUnderCursor();
    for (const note of highlighted) {
      note.setColor("#a72717", coloring);
      note.getSVGGElement()?.setAttribute("data-current-note", "true");
    }
    element.dataset.beat = String(times[index]);
    element.dataset.noteIndex = String(index);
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
