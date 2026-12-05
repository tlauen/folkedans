// Berre den lokale prøvelyttinga: same opptaktsval gjeld òg inne i melodien.
// Kjelde-MusicXML bevarer dei trykte tonane. Tider vert aldri fjerna.
(() => {
  const lib = window.folkedansNotar;
  // Dei lokalt bygde filene er kjende inngangsdata. Bevar også kjeldemerknader,
  // førslag og linjeskift i teikninga; normaliseringa fjernar fritekstretningar.
  const read = lib.readMusicXml;
  lib.readMusicXml = (xml, ...args) => ({ ...read(xml, ...args), xml });
  const original = lib.withSilentPickup;
  lib.withSilentPickup = (xml) => {
    const source = new DOMParser().parseFromString(xml, 'application/xml');
    const title = source.querySelector('work-title')?.textContent;
    const optionals = window.songdansUtkastOptionals[title];
    const doc = optionals && !optionals.initial ? source :
      new DOMParser().parseFromString(original(xml), 'application/xml');
    const measures = doc.getElementsByTagName('measure');
    for (const [bar, index] of optionals?.notes || []) {
      const note = measures[bar + (optionals.initial ? 1 : 0)].getElementsByTagName('note')[index];
      const pitch = note.getElementsByTagName('pitch')[0];
      if (pitch) note.replaceChild(doc.createElement('rest'), pitch);
    }
    return new XMLSerializer().serializeToString(doc);
  };
})();
