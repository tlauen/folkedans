import { XMLParser, XMLValidator } from "fast-xml-parser";

export type MelodyEvent = {
  start: number;
  duration: number;
  midi: number | null;
  measure: number;
};
export type MelodyData = {
  tempo: number;
  beat_unit: number;
  duration: number;
  tempo_changes?: { start: number; quarter_tempo: number }[];
  events: MelodyEvent[];
  measures: { source_measure: number; start: number; duration: number }[];
};
type Node = Record<string, any>;
const list = (value: any): Node[] =>
  value == null ? [] : Array.isArray(value) ? value : [value];
const text = (value: any): string =>
  String(value?.["#text"] ?? value ?? "").trim();
const positive = (value: any, name: string) => {
  const number = Number(text(value));
  if (!Number.isFinite(number) || number <= 0)
    throw Error(`Ugyldig ${name} i MusicXML.`);
  return number;
};
export const escapeXml = (value: string) =>
  value.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );

/** Read one vocal melody. Reject unsupported music rather than playing a partial score.
 * Rebuild a small, safe MusicXML document: supplied markup, links and arbitrary layout
 * attributes never reach the score renderer. Explicit system breaks are preserved.
 * Playback is unfolded; the safe notation keeps repeat signs.
 */
export function readMusicXml(
  input: string,
  tempo = 80,
  beatUnit = 1,
): { xml: string; song: MelodyData } {
  if (input.length > 500_000 || /<!ENTITY/i.test(input))
    throw Error(
      "MusicXML-fila er for stor eller inneheld eigendefinerte entitetar.",
    );
  // Music notation programs normally include the public MusicXML DTD. Do not fetch it.
  const source = input.replace(
    /<!DOCTYPE\s+score-partwise\s+PUBLIC\s+"[^"<>]*"\s+"[^"<>]*"\s*>/i,
    "",
  );
  if (/<!DOCTYPE/i.test(source) || XMLValidator.validate(source) !== true)
    throw Error("Fila er ikkje gyldig MusicXML.");
  const document = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@",
    parseTagValue: false,
    parseAttributeValue: false,
    trimValues: false,
  }).parse(source);
  const score = document["score-partwise"];
  if (!score || list(score.part).length !== 1)
    throw Error("Vel ei MusicXML-fil med éi melodistemme.");
  const measures = list(score.part.measure);
  if (!measures.length || measures.length > 500)
    throw Error("Fila må ha mellom 1 og 500 taktar.");
  const title = text(
    score.work?.["work-title"] || score["movement-title"],
  ).slice(0, 200);
  let divisions = 1,
    offset = 0,
    noteCount = 0,
    openTie: MelodyEvent | undefined;
  const song: MelodyData = {
    tempo,
    beat_unit: beatUnit,
    duration: 0,
    events: [],
    measures: [],
  };
  let settings = { beats: 4, unit: 4, fifths: 0, sign: "G", line: 2 };
  const prepared: {
    notes: Node[];
    settings: typeof settings;
    implicit: boolean;
    repeatStart: boolean;
    repeatEnd: number;
    systemStart: boolean;
    quarterTempo?: number;
    ending: number[];
    endingStart: string;
    endingStop: string;
  }[] = [];
  let currentEnding: number[] = [];
  for (const measure of measures) {
    const attrs = measure.attributes || {};
    if (Array.isArray(attrs))
      throw Error("Fleire taktartar i same takt er ikkje støtta.");
    if (attrs.divisions != null)
      divisions = positive(attrs.divisions, "notedeling");
    if ((attrs.staves && Number(text(attrs.staves)) !== 1) || attrs.transpose)
      throw Error(
        "Fleire notesystem og transponerande instrument er ikkje støtta.",
      );
    if (attrs.time) {
      const beats = positive(attrs.time.beats, "taktart"),
        unit = positive(attrs.time["beat-type"], "taktart");
      if (
        !Number.isInteger(beats) ||
        beats > 32 ||
        ![1, 2, 4, 8, 16, 32].includes(unit)
      )
        throw Error("Denne taktarten er ikkje støtta.");
      settings = { ...settings, beats, unit };
    }
    if (attrs.key) {
      const fifths = Number(text(attrs.key.fifths));
      if (!Number.isInteger(fifths) || Math.abs(fifths) > 7)
        throw Error("Ugyldig toneart.");
      settings = { ...settings, fifths };
    }
    if (attrs.clef) {
      const sign = text(attrs.clef.sign),
        line = Number(text(attrs.clef.line));
      if (
        !["G", "F", "C"].includes(sign) ||
        !Number.isInteger(line) ||
        line < 1 ||
        line > 5
      )
        throw Error("Denne nøkkelen er ikkje støtta.");
      settings = { ...settings, sign, line };
    }
    if (measure.backup || measure.forward || measure["measure-style"])
      throw Error("Fila må innehalde éi samanhengande melodistemme.");
    const notes: Node[] = list(measure.note).map((n) => ({
      ...n,
      quarter:
        n.grace != null ? 0 : positive(n.duration, "notelengd") / divisions,
    }));
    if (!notes.length)
      throw Error("Tomme taktar er ikkje støtta. Skriv inn ein pause.");
    for (const n of notes) {
      if (
        ++noteCount > 5000 ||
        n.chord != null ||
        (n.voice && text(n.voice) !== "1") ||
        (n.staff && text(n.staff) !== "1")
      )
        throw Error(
          "Fila må ha éi melodistemme utan akkordar eller forsiringstonar.",
        );
      if (n.quarter > 128 || (n.grace == null && n.quarter < 1 / 192))
        throw Error("Notelengda er utanfor det støtta området.");
    }
    let repeatStart = false,
      repeatEnd = 0;
    let endingStart = "",
      endingStop = "";
    for (const bar of list(measure.barline)) {
      for (const ending of list(bar.ending)) {
        const numbers = text(ending["@number"]).split(",").map(Number);
        const type = text(ending["@type"]);
        if (
          !numbers.length ||
          numbers.some((n) => !Number.isInteger(n) || n < 1 || n > 8) ||
          !["start", "stop", "discontinue"].includes(type)
        )
          throw Error("Ugyldig repetisjonsavslutning.");
        if (type === "start") {
          currentEnding = numbers;
          endingStart = numbers.join(",");
        } else endingStop = numbers.join(",");
      }
      for (const repeat of list(bar.repeat)) {
        if (repeat["@direction"] === "forward") repeatStart = true;
        if (repeat["@direction"] === "backward") {
          repeatEnd = repeat["@times"] == null ? 2 : Number(repeat["@times"]);
          if (!Number.isInteger(repeatEnd) || repeatEnd < 2 || repeatEnd > 4)
            throw Error("Ugyldig repetisjon.");
        }
      }
    }
    for (const direction of list(measure.direction)) {
      const sound = direction.sound;
      if (
        sound &&
        ["dacapo", "dalsegno", "tocoda", "fine", "segno", "coda"].some(
          (key) => sound["@" + key] != null,
        )
      )
        throw Error("D.C. og D.S. må skrivast ut før opplasting.");
    }
    prepared.push({
      quarterTempo: list(measure.direction).map(d => d.sound?.['@tempo']).filter(v => v != null).map(v => positive(v, 'tempo'))[0],
      notes,
      settings: { ...settings },
      implicit: measure["@implicit"] === "yes",
      repeatStart,
      repeatEnd,
      ending: [...currentEnding],
      endingStart,
      endingStop,
      systemStart: list(measure.print).some(
        (p) => p["@new-system"] === "yes" || p["@new-page"] === "yes",
      ),
    });
    if (endingStop) currentEnding = [];
  }
  // Expand simple repeat sections for playback. Nested/ambiguous repeats are refused.
  const order: number[] = [];
  let repeatStart = 0,
    inRepeat = false,
    repeatPass = 1;
  prepared.forEach((m, index) => {
    if (m.repeatStart) {
      if (inRepeat)
        throw Error("Nøsta repetisjonar må skrivast ut før opplasting.");
      repeatStart = index;
      repeatPass = 1;
      inRepeat = true;
    }
    if (!m.ending.length || m.ending.includes(repeatPass)) order.push(index);
    if (m.repeatEnd) {
      // Make implicit starts explicit so the renderer follows the same sections.
      prepared[repeatStart].repeatStart = true;
      for (let pass = 1; pass < m.repeatEnd; pass++)
        for (let i = repeatStart; i <= index; i++)
          if (
            !prepared[i].ending.length ||
            prepared[i].ending.includes(pass + 1)
          )
            order.push(i);
      repeatStart = index + 1;
      repeatPass = m.repeatEnd;
      inRepeat = false;
    } else if (m.ending.length && !inRepeat) repeatStart = index + 1;
    else if (!m.ending.length && !inRepeat) repeatPass = 1;
  });
  if(prepared.some((_m,i)=>!order.includes(i))) throw Error("Ei repetisjonsavslutning blir aldri spelt. Kontroller repetisjonane.");
  if (currentEnding.length) throw Error("Uafslutta repetisjonsavslutning.");
  if (inRepeat || order.length > 1000)
    throw Error("Ufullstendig eller for lang repetisjon.");
  let body = "",
    previousSettings: typeof settings | undefined;
  const writtenMeasures = new Map<number, string>();
  const first = prepared[0];
  const hasPickup =
    first.notes.reduce((sum, n) => sum + n.quarter, 0) <
    (first.settings.beats * 4) / first.settings.unit - 1e-6;
  for (const [index, sourceIndex] of order.entries()) {
    const bodyStart = body.length;
    const m = prepared[sourceIndex],
      start = offset,
      s = m.settings;
    if (m.quarterTempo) {
      (song.tempo_changes ??= []).push({ start, quarter_tempo: m.quarterTempo });
    }
    body += `<measure number="${hasPickup ? index : index + 1}" implicit="yes">`;
    if (m.systemStart && index > 0) body += '<print new-system="yes"/>';
    const attributes: string[] = [];
    if (!previousSettings) attributes.push("<divisions>192</divisions>");
    if (!previousSettings || previousSettings.fifths !== s.fifths)
      attributes.push(`<key><fifths>${s.fifths}</fifths></key>`);
    if (
      !previousSettings ||
      previousSettings.beats !== s.beats ||
      previousSettings.unit !== s.unit
    )
      attributes.push(
        `<time><beats>${s.beats}</beats><beat-type>${s.unit}</beat-type></time>`,
      );
    if (
      !previousSettings ||
      previousSettings.sign !== s.sign ||
      previousSettings.line !== s.line
    )
      attributes.push(
        `<clef><sign>${s.sign}</sign><line>${s.line}</line></clef>`,
      );
    if (attributes.length)
      body += `<attributes>${attributes.join("")}</attributes>`;
    if (m.quarterTempo) body += `<direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${m.quarterTempo}</per-minute></metronome></direction-type><sound tempo="${m.quarterTempo}"/></direction>`;
    previousSettings = s;
    for (const n of m.notes) {
      const duration = Math.round(n.quarter * 192) / 192;
      if (Math.abs(duration - n.quarter) > 1e-6)
        throw Error("Notelengda kan ikkje gjengjevast presist.");
      let midi: number | null = null,
        pitchXml = "<rest/>";
      if (n.rest == null) {
        const pitch = n.pitch,
          step = text(pitch?.step),
          octave = Number(text(pitch?.octave)),
          alter = Number(text(pitch?.alter) || 0);
        if (
          !/^[A-G]$/.test(step) ||
          !Number.isInteger(octave) ||
          octave < 0 ||
          octave > 8 ||
          !Number.isInteger(alter) ||
          Math.abs(alter) > 2
        )
          throw Error("Ugyldig tonehøgd.");
        midi =
          12 * (octave + 1) +
          ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[step] ?? 0) +
          alter;
        if (midi < 21 || midi > 108)
          throw Error("Ein tone ligg utanfor pianoet.");
        pitchXml = `<pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch>`;
      }
      // Slurs are engraving only. They must never merge played notes as ties do.
      const slurs = list(n.notations)
        .flatMap((notation) => list(notation.slur))
        .map((slur) => {
          const type = text(slur["@type"]),
            number = Number(text(slur["@number"]) || 1);
          if (
            !["start", "stop"].includes(type) ||
            !Number.isInteger(number) ||
            number < 1 ||
            number > 16
          )
            throw Error("Ugyldig fraseringsboge.");
          return `<slur type="${type}" number="${number}"/>`;
        });
      const ties = list(n.tie).map((t) => text(t["@type"]));
      if (ties.some((t) => !["start", "stop"].includes(t)))
        throw Error("Ugyldig bindeboge.");
      if (ties.includes("stop")) {
        if (!openTie || midi === null || openTie.midi !== midi)
          throw Error("Bindebogen passar ikkje til førre tone.");
        openTie.duration += duration;
      } else {
        if (openTie) throw Error("Bindebogen manglar avslutning.");
        song.events.push({ start: offset, duration, midi, measure: index + 1 });
      }
      openTie = ties.includes("start") ? song.events.at(-1) : undefined;
      const types = [
        "whole",
        "half",
        "quarter",
        "eighth",
        "16th",
        "32nd",
        "64th",
        "128th",
      ];
      let type = text(n.type),
        dots = list(n.dot).length,
        normal = 0,
        actual = 0;
      if (n["time-modification"]) {
        normal = positive(n["time-modification"]["normal-notes"], "tuplet");
        actual = positive(n["time-modification"]["actual-notes"], "tuplet");
      }
      if (!types.includes(type)) {
        const candidates = types.flatMap((t, i) =>
          [0, 1, 2].map((d) => ({
            t,
            d,
            value: (4 / 2 ** i) * (2 - 1 / 2 ** d),
          })),
        );
        const match = candidates.find(
          (c) => Math.abs(c.value - duration) < 1e-6,
        );
        const triplet = match
          ? undefined
          : candidates.find(
              (c) => Math.abs((c.value * 2) / 3 - duration) < 1e-6,
            );
        if (!match && !triplet)
          throw Error("Notelengda manglar gyldig notetype.");
        type = (match || triplet)!.t;
        dots = (match || triplet)!.d;
        if (triplet) {
          actual = 3;
          normal = 2;
        }
      }
      if (
        dots > 2 ||
        (actual &&
          (!Number.isInteger(actual) ||
            actual > 16 ||
            !Number.isInteger(normal) ||
            normal > 16))
      )
        throw Error("Ugyldig punktering eller tuplet.");
      const typeLength =
        (4 / 2 ** types.indexOf(type)) *
        (2 - 1 / 2 ** dots) *
        (actual ? normal / actual : 1);
      if (n.grace == null && Math.abs(typeLength - duration) > 1e-6)
        throw Error("Notetypen og notelengda stemmer ikkje overeins.");
      body += `<note>${n.grace != null ? '<grace slash="yes"/>' : ""}${pitchXml}${n.grace != null ? "" : `<duration>${Math.round(duration * 192)}</duration>`}${ties.map((t) => `<tie type="${t}"/>`).join("")}<type>${type}</type>${"<dot/>".repeat(dots)}`;
      if (actual)
        body += `<time-modification><actual-notes>${actual}</actual-notes><normal-notes>${normal}</normal-notes></time-modification>`;
      if (ties.length || slurs.length)
        body += `<notations>${ties.map((t) => `<tied type="${t}"/>`).join("")}${slurs.join("")}</notations>`;
      for (const lyric of list(n.lyric).slice(0, 4)) {
        const syllable = text(lyric.text).slice(0, 120),
          syllabic = text(lyric.syllabic);
        if (syllable)
          body += `<lyric number="${escapeXml(text(lyric["@number"]) || "1")}">${["single", "begin", "middle", "end"].includes(syllabic) ? `<syllabic>${syllabic}</syllabic>` : ""}<text>${escapeXml(syllable)}</text></lyric>`;
      }
      body += "</note>";
      offset += duration;
    }
    song.measures.push({
      source_measure: sourceIndex + 1,
      start,
      duration: offset - start,
    });
    body += "</measure>";
    if (!writtenMeasures.has(sourceIndex)) {
      let written = body
        .slice(bodyStart)
        .replace(
          /<measure number="\d+"/,
          `<measure number="${hasPickup ? sourceIndex : sourceIndex + 1}"`,
        );
      if (m.repeatStart)
        written = written.replace(
          "</measure>",
          '<barline location="left"><repeat direction="forward"/></barline></measure>',
        );
      if (m.repeatEnd)
        written = written.replace(
          "</measure>",
          `<barline location="right"><repeat direction="backward" times="${m.repeatEnd}"/></barline></measure>`,
        );
      if (m.endingStart)
        written = written.replace(
          "</measure>",
          `<barline location="left"><ending number="${m.endingStart}" type="start"/></barline></measure>`,
        );
      if (m.endingStop)
        written = written.replace(
          "</measure>",
          `<barline location="right"><ending number="${m.endingStop}" type="stop"/></barline></measure>`,
        );
      writtenMeasures.set(sourceIndex, written);
    }
  }
  if (openTie) throw Error("Siste bindeboge manglar avslutning.");
  if (offset > 4096) throw Error("Melodien er for lang.");
  // Grace notation consumes no metrical time. Playback borrows at most an
  // eighth of a quarter beat (or 1/4 of the main note), without changing the bar.
  for (let i = 0; i < song.events.length; i++)
    if (song.events[i].duration === 0) {
      let end = i;
      while (end < song.events.length && song.events[end].duration === 0) end++;
      const next = song.events[end];
      if (!next || next.midi === null)
        throw Error("Forsiring må stå før ein hovudtone.");
      const borrowed = Math.min(0.125, next.duration / 4);
      const start = next.start;
      for (let j = i; j < end; j++) {
        song.events[j].start = start + ((j - i) * borrowed) / (end - i);
        song.events[j].duration = borrowed / (end - i);
      }
      next.start += borrowed;
      next.duration -= borrowed;
      i = end;
    }
  song.duration = offset;
  return {
    song,
    xml: `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>${escapeXml(title)}</work-title></work><part-list><score-part id="P1"><part-name>Melodi</part-name></score-part></part-list><part id="P1">${Array.from(writtenMeasures.values()).join("")}</part></score-partwise>`,
  };
}
