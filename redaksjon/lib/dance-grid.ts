export const gridFields = [
  "Namn",
  "Kjelde",
  "Sidetal",
  "Kategori",
  "Underkategori",
  "Tradisjonsområde",
  "Rettleiing",
  "Lydopptak",
  "Film",
  "Brigde",
  "Vers",
] as const;
/** Excel/Sheets clipboard is TSV, with quotes around cells containing newlines. */
export function readGridPaste(text: string): string[][] {
  if (text.length > 200000) throw Error("Lim inn eit mindre område om gongen.");
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && (quoted || !cell)) {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "\t" || c === "\n" || c === "\r")) {
      row.push(cell);
      cell = "";
      if (c !== "\t") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (quoted) throw Error("Utklippet har ei uavslutta tekstcelle.");
  if (cell || row.length) rows.push([...row, cell]);
  if (
    rows.some((r) => r.some((c) => c.length > 8000)) ||
    rows.reduce((n, r) => n + r.length, 0) > 1000
  )
    throw Error("Utklippet har for mange eller for lange celler.");
  return rows;
}
