import { z } from "zod";
export const danceCategories = [
  "songdans",
  "turdans",
  "songleik",
  "runddans",
  "bygdedans",
  "dans1900",
] as const;
export const categoryNames: Record<string, string> = {
  songdans: "Songdans",
  turdans: "Turdans",
  songleik: "Songleik",
  runddans: "Runddans",
  bygdedans: "Bygdedans",
  dans1900: "1900-talsdans",
};
export const danceFields = [
  "Namn",
  "Kategori",
  "Underkategori",
  "Tradisjonsområde",
  "Kjelde",
  "Sidetal",
  "Rettleiing",
  "Lydopptak",
  "Film",
  "Brigde",
  "Vers",
] as const;
export type DanceData = Record<string, string>;
export const categoryInput = z.enum(danceCategories);
export function cleanDanceData(
  input: unknown,
  previous?: DanceData,
): DanceData {
  const raw = z.record(z.string(), z.string().max(8000)).parse(input);
  const data = Object.fromEntries(
    danceFields.map((k) => [k, (raw[k] || "").trim()]),
  );
  if (!data.Namn || data.Namn.length > 250)
    throw Error("Oppgi eit namn på høgst 250 teikn.");
  for (const key of ["Rettleiing", "Lydopptak", "Film"])
    for (const value of data[key] === previous?.[key]
      ? []
      : data[key].split(/\s+/).filter(Boolean)) {
      // Preserve legacy rich-text cells on import; editorial replacements are plain URLs.
      if (!/^https?:\/\//i.test(value))
        throw Error(
          key + ": bruk heile http- eller https-lenkjer, éi per linje.",
        );
      const url = new URL(value);
      if (url.username || url.password)
        throw Error("Lenkjer kan ikkje innehalde innloggingsdata.");
    }
  return data;
}
/** Quoted commas, embedded newlines, BOM and CRLF; reject malformed/truncated feeds. */
export function readDanceCsv(text: string) {
  if (text.length > 5_000_000 || /^\s*</.test(text))
    throw Error("Ugyldig CSV-svar frå Google.");
  const result: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (quoted || !cell) quoted = !quoted;
      else throw Error("Ugyldig CSV-sitering.");
    } else if (!quoted && (c === "," || c === "\n" || c === "\r")) {
      row.push(cell);
      cell = "";
      if (c !== ",") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        if (row.some(Boolean)) result.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (quoted) throw Error("Ufullstendig CSV-fil.");
  if (cell || row.length) {
    row.push(cell);
    result.push(row);
  }
  const headers = result.shift() || [];
  if (
    !headers.includes("Namn") ||
    !headers.includes("Kjelde") ||
    !headers.includes("Sidetal") ||
    new Set(headers).size !== headers.length
  )
    throw Error("Google-lista manglar venta kolonnar.");
  return result
    .map((values) => {
      if (values.length > headers.length)
        throw Error("For mange kolonnar i CSV.");
      return Object.fromEntries(
        headers.map((k, i) => [k, (values[i] || "").trim()]),
      );
    })
    .filter((r) => r.Namn);
}
