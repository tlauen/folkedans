"use client";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ClipboardEvent,
} from "react";
import { saveDanceGridAction } from "@/app/dance-actions";
import { gridFields, readGridPaste } from "@/lib/dance-grid";
import type { DanceRow } from "@/lib/dances";
import type { DanceData } from "@/lib/dance-input";
type Edit = { data: DanceData; key: string };
const pageSize = 50;
export default function DanceSheet({
  rows,
  category,
}: {
  rows: DanceRow[];
  category: string;
}) {
  const [edits, setEdits] = useState<Record<string, Edit>>({}),
    [sent, setSent] = useState<Record<string, DanceData>>({}),
    [added, setAdded] = useState<DanceRow[]>([]),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(false),
    [reason, setReason] = useState("Retting frå listeredigeringa."),
    [message, setMessage] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({});
  const table = useRef<HTMLTableElement>(null);
  const all = [...rows, ...added],
    visible = all.slice(page * pageSize, (page + 1) * pageSize),
    dirty = Object.keys(edits).length;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const value = (r: DanceRow) => edits[r.id]?.data || sent[r.id] || r.data;
  function update(r: DanceRow, field: string, text: string) {
    const data = { ...value(r), [field]: text };
    setEdits((old) => {
      const next = { ...old },
        base = sent[r.id] || r.data;
      if (gridFields.every((f) => (data[f] || "") === (base[f] || "")))
        delete next[r.id];
      else next[r.id] = { data, key: crypto.randomUUID() };
      return next;
    });
    setErrors((old) => ({ ...old, [r.id]: "" }));
  }
  function focus(row: number, col: number) {
    const field = table.current?.querySelector<HTMLTextAreaElement>(
      `[data-cell="${row}:${col}"]`,
    );
    if (!field || field.disabled) return false;
    field.focus();
    field.select();
    return true;
  }
  function keyboard(
    e: KeyboardEvent<HTMLTextAreaElement>,
    row: number,
    col: number,
  ) {
    const input = e.currentTarget,
      start = input.selectionStart,
      end = input.selectionEnd;
    if (e.key === "Tab") {
      let nextRow = row,
        nextCol = col + (e.shiftKey ? -1 : 1);
      if (nextCol < 0) {
        nextRow--;
        nextCol = gridFields.length - 1;
      }
      if (nextCol >= gridFields.length) {
        nextRow++;
        nextCol = 0;
      }
      if (nextRow >= 0 && nextRow < visible.length && focus(nextRow, nextCol)) {
        e.preventDefault();
      }
      return;
    }
    if (e.key === "Enter" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      focus(row + (e.shiftKey ? -1 : 1), col);
    } else if (e.key === "ArrowUp" && start === 0 && end === 0) {
      e.preventDefault();
      focus(row - 1, col);
    } else if (
      e.key === "ArrowDown" &&
      end === input.value.length &&
      start === end
    ) {
      e.preventDefault();
      focus(row + 1, col);
    } else if (e.key === "ArrowLeft" && start === 0 && end === 0 && col > 0) {
      e.preventDefault();
      focus(row, col - 1);
    } else if (
      e.key === "ArrowRight" &&
      end === input.value.length &&
      start === end
    ) {
      e.preventDefault();
      focus(row, col + 1);
    }
  }
  function paste(
    e: ClipboardEvent<HTMLTextAreaElement>,
    row: number,
    col: number,
  ) {
    const text = e.clipboardData.getData("text/plain");
    const fromSheet = e.clipboardData.getData("text/html").includes("<table");
    if (!text.includes("\t") && !fromSheet) return;
    e.preventDefault();
    try {
      const cells = readGridPaste(text);
      if (
        cells.length + row > visible.length ||
        cells.some((r) => r.length + col > gridFields.length)
      )
        throw Error(
          "Utklippet går utanfor radene eller kolonnane på denne sida. Legg til rader først, eller lim inn eit mindre område.",
        );
      if (
        cells.some(
          (_, i) => visible[row + i].version === 0 && sent[visible[row + i].id],
        )
      )
        throw Error("Ei ny rad er alt send til vurdering.");
      const patches: Record<string, Edit> = {};
      for (let i = 0; i < cells.length; i++) {
        const r = visible[row + i],
          data = { ...value(r) };
        cells[i].forEach((v, j) => (data[gridFields[col + j]] = v));
        patches[r.id] = { data, key: crypto.randomUUID() };
      }
      setEdits((old) => {
        const next = { ...old };
        for (const [id, edit] of Object.entries(patches)) {
          const base = sent[id] || all.find((r) => r.id === id)!.data;
          if (gridFields.every((f) => (edit.data[f] || "") === (base[f] || "")))
            delete next[id];
          else next[id] = edit;
        }
        return next;
      });
      setMessage(
        "Utklippet er lagt inn. Kontroller endringane før du sender dei.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Utklippet kunne ikkje lesast.",
      );
    }
  }
  async function save() {
    if (!dirty || busy) return;
    setBusy(true);
    setMessage("Sender endringar …");
    const pending = Object.entries(edits);
    let saved = 0;
    try {
      for (let i = 0; i < pending.length; i += 50) {
        const batch = pending.slice(i, i + 50);
        const response = await saveDanceGridAction({
          reason,
          rows: batch.map(([id, edit]) => {
            const r = all.find((r) => r.id === id)!;
            return {
              id,
              version: r.version,
              category: r.category,
              data: edit.data,
              request_key: edit.key,
            };
          }),
        });
        if (response.error) {
          setMessage(response.error);
          return;
        }
        const accepted = response.results.filter((r) => r.ok);
        saved += accepted.length;
        setSent((old) => {
          const next = { ...old };
          for (const r of accepted) next[r.id] = edits[r.id].data;
          return next;
        });
        setEdits((old) => {
          const next = { ...old };
          for (const r of accepted) delete next[r.id];
          return next;
        });
        setErrors((old) => {
          const next = { ...old };
          for (const r of response.results) next[r.id] = r.error || "";
          return next;
        });
      }
      setMessage(
        `${saved} av ${pending.length} ${pending.length === 1 ? "rad er send" : "rader er sende"} til vurdering.${saved < pending.length ? " Rader med feil er framleis merkte og kan rettast." : ""}`,
      );
    } catch {
      setMessage(
        "Svaret kom ikkje fram. Endringane er bevarte her; prøv å sende igjen.",
      );
    } finally {
      setBusy(false);
    }
  }
  function add() {
    const row: DanceRow = {
      id: crypto.randomUUID(),
      category,
      version: 0,
      active: false,
      data: Object.fromEntries(gridFields.map((f) => [f, ""])),
    };
    setAdded((old) => [...old, row]);
    setPage(Math.floor(all.length / pageSize));
    setTimeout(() => focus(all.length % pageSize, 0), 0);
  }
  return (
    <section aria-label="Rediger lista">
      <p id="sheet-help">
        Skriv direkte i cellene. Tab flyttar til neste celle; Enter flyttar ned.
        Piltastane flyttar mellom celler når markøren står ved kanten av
        teksten. Du kan lime inn fleire celler frå Excel eller Google Sheets.
        Endringane blir sende som framlegg.
      </p>
      <div className="sheet-tools">
        <button type="button" disabled={busy} onClick={add}>
          Legg til rad i tabellen
        </button>
        <button type="button" disabled={!dirty || busy} onClick={save}>
          Send endringar til vurdering
          {dirty ? ` (${dirty} ${dirty === 1 ? "rad" : "rader"})` : ""}
        </button>
      </div>
      <label className="sheet-reason">
        Grunngjeving
        <input
          value={reason}
          disabled={busy}
          maxLength={2000}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <p role="status">
        {message ||
          `${dirty} ${dirty === 1 ? "rad" : "rader"} med endringar som ikkje er sende.`}
      </p>
      <div
        className="table-wrap dance-sheet-wrap"
        role="region"
        aria-label="Redigerbare celler"
        tabIndex={0}
      >
        <table
          className="dance-sheet"
          ref={table}
          aria-describedby="sheet-help"
        >
          <thead>
            <tr>
              <th scope="col">Rad</th>
              {gridFields.map((f) => (
                <th scope="col" key={f}>
                  {f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => (
              <tr
                key={r.id}
                data-dance-row
                data-category={r.category}
                data-name={r.data.Namn}
                className={edits[r.id] ? "sheet-dirty" : undefined}
              >
                <th scope="row">
                  <span>{page * pageSize + i + 1}</span>
                  {r.version > 0 && (
                    <a
                      href={"/folkedans/lister/" + r.id}
                      aria-label={"Opne rad: " + r.data.Namn}
                    >
                      Opne
                    </a>
                  )}
                  {sent[r.id] && !edits[r.id] && (
                    <small>Sendt til vurdering</small>
                  )}
                  {errors[r.id] && <p role="alert">{errors[r.id]}</p>}
                </th>
                {gridFields.map((field, j) => (
                  <td
                    key={field}
                    className={
                      (value(r)[field] || "") !==
                      ((sent[r.id] || r.data)[field] || "")
                        ? "sheet-cell-dirty"
                        : undefined
                    }
                  >
                    <textarea
                      rows={1}
                      value={value(r)[field] || ""}
                      disabled={
                        busy || (r.version === 0 && Boolean(sent[r.id]))
                      }
                      aria-label={
                        field +
                        " – " +
                        (r.data.Namn || "Ny rad " + (page * pageSize + i + 1))
                      }
                      data-cell={i + ":" + j}
                      maxLength={field === "Namn" ? 250 : 8000}
                      onChange={(e) => update(r, field, e.target.value)}
                      onKeyDown={(e) => keyboard(e, i, j)}
                      onPaste={(e) => paste(e, i, j)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all.length && (
        <p>Ingen oppføringar. Du kan leggje til ei ny rad i tabellen.</p>
      )}
      <div className="sheet-tools">
        <button
          type="button"
          disabled={!page || busy}
          onClick={() => setPage((p) => p - 1)}
        >
          ← Førre side
        </button>
        <span>
          Side {page + 1} av {Math.max(1, Math.ceil(all.length / pageSize))} ·{" "}
          {all.length} rader
        </span>
        <button
          type="button"
          disabled={(page + 1) * pageSize >= all.length || busy}
          onClick={() => setPage((p) => p + 1)}
        >
          Neste side →
        </button>
      </div>
    </section>
  );
}
