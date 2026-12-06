"use client";
import { useState } from "react";
import { saveContentAction } from "@/app/content-actions";
type Token = {
  kind: string;
  text: string | null;
  signs: string[];
  start: number;
  end: number;
};
type Song = {
  karaoke: {
    verses: {
      number: number;
      lines: { chorus?: boolean; tokens: Token[] }[];
    }[];
    events?: { start: number; duration: number; midi: number | null }[];
  };
};
export default function ScansionEditor({
  id,
  path,
  site,
  html,
  version,
  canPublish,
}: {
  id: string;
  path: string;
  site: string;
  html: string;
  version: number;
  canPublish: boolean;
}) {
  const [song, setSong] = useState<Song>(() => JSON.parse(html));
  function change(
    v: number,
    l: number,
    t: number,
    key: string,
    value: unknown,
  ) {
    setSong((old) => {
      const next = structuredClone(old);
      Object.assign(next.karaoke.verses[v].lines[l].tokens[t], {
        [key]: value,
      });
      return next;
    });
  }
  return (
    <form action={saveContentAction} className="editor-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="site" value={site} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="html" value={JSON.stringify(song)} />
      <p>
        Rett tekststavingar, rytmeteikn og tidsplassering per vers. Tida er i
        firedelsslag. Rytmeteikn: | = åttandedel, − (skriv -) = firedel, . =
        punktering. Songens faste versgrenser og kjeldeutsnitt blir bevarte.
        Lydnotane kan rettast nedanfor.
      </p>
      {song.karaoke.verses.map((verse, v) => (
        <details key={v}>
          <summary>Vers {verse.number}</summary>
          {verse.lines.map((line, l) => (
            <fieldset key={l}>
              <legend>{line.chorus ? "Omkved" : "Linje " + (l + 1)}</legend>
              {line.tokens.map((token, t) =>
                token.kind === "bar" ? null : (
                  <div key={t} className="scansion-edit-token">
                    <label>
                      Staving
                      <input
                        value={token.text ?? ""}
                        disabled={token.kind === "pause"}
                        onChange={(e) =>
                          change(v, l, t, "text", e.target.value)
                        }
                        maxLength={100}
                      />
                    </label>
                    <label>
                      Rytmeteikn
                      <input
                        value={token.signs.join(" ")}
                        onChange={(e) =>
                          change(
                            v,
                            l,
                            t,
                            "signs",
                            e.target.value.trim().split(/\s+/).filter(Boolean),
                          )
                        }
                      />
                    </label>
                    <label>
                      Start
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={token.start}
                        onChange={(e) =>
                          change(v, l, t, "start", Number(e.target.value))
                        }
                      />
                    </label>
                    <label>
                      Slutt
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={token.end}
                        onChange={(e) =>
                          change(v, l, t, "end", Number(e.target.value))
                        }
                      />
                    </label>
                  </div>
                ),
              )}
            </fieldset>
          ))}
        </details>
      ))}
      {song.karaoke.events && (
        <details>
          <summary>Notane i skanderingsavspelinga</summary>
          <p>
            MIDI-tonehøgd: 60 er midtre C. Tomt felt er pause. Ved rytmeretting
            må tidsplasseringa her stemme med stavingane over.
          </p>
          {song.karaoke.events.map((note, i) => (
            <div className="scansion-edit-token" key={i}>
              {(["start", "duration", "midi"] as const).map((key) => (
                <label key={key}>
                  {key === "start"
                    ? "Start"
                    : key === "duration"
                      ? "Lengd"
                      : "MIDI-tone"}
                  <input
                    type="number"
                    step={key === "midi" ? "1" : "any"}
                    value={note[key] ?? ""}
                    onChange={(e) =>
                      setSong((old) => {
                        const next = structuredClone(old);
                        next.karaoke.events![i][key] =
                          e.target.value === "" && key === "midi"
                            ? (null as never)
                            : Number(e.target.value);
                        return next;
                      })
                    }
                  />
                </label>
              ))}
            </div>
          ))}
        </details>
      )}
      <label>
        Kva er retta?
        <textarea name="reason" required maxLength={2000} />
      </label>
      <div className="actions">
        <button name="operation" value="draft">
          Lagre utkast
        </button>
        {canPublish && (
          <button name="operation" value="publish" className="primary">
            Publiser skanderinga
          </button>
        )}
      </div>
    </form>
  );
}
