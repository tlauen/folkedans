"use client";
import { useActionState } from "react";
import { sendPageFeedback } from "./actions";
export default function FeedbackForm({
  path,
  targets,
  submission,
}: {
  path: string;
  targets: { id: string; label: string }[];
  submission: string;
}) {
  const [state, action, pending] = useActionState(sendPageFeedback, {
    ok: false,
    message: "",
  });
  if (state.ok) return <p role="status">{state.message}</p>;
  return (
    <form action={action} className="editor-form">
      <input name="path" type="hidden" value={path} />
      <input name="submission_id" type="hidden" value={submission} />
      <label>
        Kva gjeld tilbakemeldinga?
        <select name="target_id">
          <option value="">Heile sida</option>
          {targets.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Kommentar
        <textarea name="comment" required maxLength={5000} rows={6} />
      </label>
      <details>
        <summary>Namn og e-post (valfritt)</summary>
        <label>
          Namn
          <input name="contact_name" maxLength={200} autoComplete="name" />
        </label>
        <label>
          E-post
          <input
            name="contact_email"
            type="email"
            maxLength={254}
            autoComplete="email"
          />
        </label>
        <label>
          <input name="wants_credit" type="checkbox" /> Eg ønskjer å bli
          kreditert dersom bidraget mitt blir brukt.
        </label>
      </details>
      <p>Sendast til redaksjonen. Blir ikkje publisert automatisk.</p>
      <button disabled={pending}>
        {pending ? "Sender …" : "Send tilbakemelding"}
      </button>
      <p role="status">{state.message}</p>
    </form>
  );
}
