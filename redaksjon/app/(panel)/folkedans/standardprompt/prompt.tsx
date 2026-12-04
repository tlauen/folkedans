"use client";
import { useRef, useState } from "react";
export default function Prompt({
  text,
  id,
  label,
  buttonLabel,
}: {
  text: string;
  id: string;
  label: string;
  buttonLabel: string;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Prompten er kopiert.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setMessage("Teksten er merkt. Bruk kopieringsfunksjonen på eininga di.");
    }
  }
  return (
    <div className="editor-form">
      <div>
        <button type="button" onClick={copy}>
          {buttonLabel}
        </button>
      </div>
      <p role="status">{message}</p>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        ref={input}
        readOnly
        rows={32}
        value={text}
        spellCheck={false}
      />
    </div>
  );
}
