"use client";
import { useState } from "react";
import Link from "next/link";
import { kindNames, type Entity, type Kind } from "@/lib/domain";
import { mergeCopy } from "@/lib/merge-copy";
export default function RegisterResults({
  items,
  kind,
}: {
  items: Entity[];
  kind: Kind;
}) {
  const copy = mergeCopy[kind];
  const [selected, setSelected] = useState<string[]>([]);
  const all = items.length > 0 && selected.length === items.length;
  return (
    <section aria-label={kindNames[kind] + " · Søketreff"}>
      <div className="merge-toolbar">
        <label className="check">
          <input
            type="checkbox"
            checked={all}
            disabled={!items.length}
            onChange={(e) =>
              setSelected(e.target.checked ? items.map((e) => e.id) : [])
            }
          />
          Vel alle treffa på denne sida
        </label>
        <p aria-live="polite">{selected.length} valde</p>
        <Link
          href={
            selected.length >= 2
              ? "/register/sla-saman?" +
                new URLSearchParams({ ids: selected.join(",") })
              : "#"
          }
          className={
            "button " + (selected.length >= 2 ? "primary" : "disabled")
          }
          aria-disabled={selected.length < 2}
          onClick={(e) => {
            if (selected.length < 2) e.preventDefault();
          }}
        >
          Slå saman valde →
        </Link>
      </div>
      <p className="hint">{copy.selectionHelp}</p>
      <div className="register-list">
        {items.map((e) => (
          <div className="register-row selectable-row" key={e.id}>
            <label className="check">
              <input
                type="checkbox"
                aria-label={
                  "Vel " +
                  e.label +
                  " · " +
                  (copy.summaryFields
                    .map((key) => e.details[key])
                    .filter(Boolean)
                    .join(" · ") || e.id)
                }
                checked={selected.includes(e.id)}
                onChange={(event) =>
                  setSelected(
                    event.target.checked
                      ? [...selected, e.id]
                      : selected.filter((id) => id !== e.id),
                  )
                }
              />
              <span>
                <strong>{e.label}</strong>
                <small>
                  {copy.summaryFields
                    .map((key) => e.details[key])
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <small>
                  Originalformer: {e.aliases.join(" · ") || e.label}
                </small>
              </span>
            </label>
            <Link href={"/register/" + e.id}>
              {e.count} {e.count === 1 ? "kopling" : "koplingar"}{" "}
              <span className="sr-only">til {e.label}</span> →
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
