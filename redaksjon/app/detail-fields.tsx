"use client";
import { useId } from "react";
import { detailsFields, type Kind } from "@/lib/domain";
import { fieldHelp } from "@/lib/field-help";
export default function DetailFields({
  kind,
  value,
  onChange,
}: {
  kind: Kind;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}) {
  const prefix = useId();
  return (
    <>
      {detailsFields[kind].map(([key, title]) => {
        const id = prefix + "-" + key,
          helpId = id + "-help";
        return (
          <div className="detail-field" key={key}>
            <label htmlFor={id}>
              {title} <span className="field-optional">(valfritt)</span>
            </label>
            <input
              id={id}
              aria-describedby={helpId}
              maxLength={3000}
              value={value[key] || ""}
              onChange={(event) =>
                onChange({ ...value, [key]: event.target.value })
              }
            />
            <p className="hint" id={helpId}>
              {fieldHelp[kind][key]}
            </p>
          </div>
        );
      })}
    </>
  );
}
