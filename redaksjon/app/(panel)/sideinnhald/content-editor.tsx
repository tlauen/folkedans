"use client";
import { useEffect, useRef, useState } from "react";
import { saveContentAction } from "@/app/content-actions";
export default function ContentEditor({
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
  const editor = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(html);
  const [links, setLinks] = useState<{ label: string; href: string }[]>([]);
  const readLinks = () =>
    setLinks(
      [...(editor.current?.querySelectorAll("a[href]") || [])].map((a) => ({
        label: a.textContent || "Lenkje",
        href: a.getAttribute("href") || "",
      })),
    );
  useEffect(readLinks, []);
  return (
    <form
      action={saveContentAction}
      className="editor-form"
      onSubmit={() => {
        if (editor.current) setValue(editor.current.innerHTML);
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="site" value={site} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="html" value={value} />
      <div
        ref={editor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Rediger teksten"
        aria-multiline="true"
        className="content-rich-editor"
        dangerouslySetInnerHTML={{ __html: html }}
        onInput={(e) => {
          setValue(e.currentTarget.innerHTML);
          readLinks();
        }}
      />
      {links.map((link, i) => (
        <label key={i}>
          Lenkje: {link.label}
          <input
            type="text"
            value={link.href}
            onChange={(e) => {
              const a = editor.current?.querySelectorAll("a[href]")[i];
              a?.setAttribute("href", e.target.value);
              setValue(editor.current?.innerHTML || "");
              readLinks();
            }}
          />
        </label>
      ))}
      <p className="field-help">
        Rediger direkte i teksten. Bruk Shift+Enter for eit linjeskift i eit
        vers.
      </p>
      <label>
        Kva er endra?
        <textarea name="reason" required maxLength={2000} />
      </label>
      <div className="actions">
        <button name="operation" value="draft">
          Lagre utkast
        </button>
        {canPublish && (
          <button className="primary" name="operation" value="publish">
            Publiser teksten
          </button>
        )}
      </div>
    </form>
  );
}
