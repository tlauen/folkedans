"use client";
import { useState } from "react";
import { createAuthClient } from "@neon/auth/next";
const auth = createAuthClient();
export default function EmailForm() {
  const [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/profile/email/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Bytet kunne ikkje startast.");
      let sent = false;
      try {
        const result = await auth.emailOtp.sendVerificationOtp({
          email: data.email,
          type: "sign-in",
        });
        sent = !result.error;
      } catch {}
      window.location.assign("/epostbyte" + (sent ? "?sendt=1" : ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prøv igjen.");
      setBusy(false);
    }
  }
  return (
    <form className="editor-form" onSubmit={submit}>
      <label>
        Ny e-postadresse
        <input
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <p>
        Du får ein eingongskode på den nye adressa. Den gamle adressa gjeld til
        bytet er stadfesta.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy}>
        {busy ? "Vent litt …" : "Send stadfestingskode"}
      </button>
    </form>
  );
}
