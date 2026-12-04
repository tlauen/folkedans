"use client";
import { useRef, useState } from "react";
export default function Prompt({ text }: { text: string }) {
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
          Kopier standardprompten
        </button>
      </div>
      <p role="status">{message}</p>
      <label htmlFor="musicxml-standardprompt">Standardprompt</label>
      <textarea
        id="musicxml-standardprompt"
        ref={input}
        readOnly
        rows={32}
        value={text}
        spellCheck={false}
      />
    </div>
  );
}
