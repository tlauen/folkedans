"use client";
import { useState } from "react";
import { createAuthClient } from "@neon/auth/next";
const auth = createAuthClient();
export default function LoginForm() {
  const [email, setEmail] = useState(""),
    [otp, setOtp] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!sent) {
        const r = await auth.emailOtp.sendVerificationOtp({
          email,
          type: "sign-in",
        });
        if (r.error)
          throw Error("Koden kunne ikkje sendast. Prøv igjen seinare.");
        setSent(true);
      } else {
        const r = await auth.signIn.emailOtp({ email, otp });
        if (r.error) throw Error("Koden er ugyldig eller har gått ut.");
        window.location.assign("/framlegg");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prøv igjen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="stack narrow">
      <label>
        E-post
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          readOnly={sent}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {sent && (
        <>
          <p className="muted">
            Dersom adressa har aktiv tilgang, får du ein eingongskode på e-post.
          </p>
          <label>
            Eingongskode
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={10}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          </label>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy}>
        {busy ? "Vent litt …" : sent ? "Logg inn" : "Send eingongskode"}
      </button>
      {sent && (
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setSent(false);
            setOtp("");
          }}
        >
          Bruk ei anna adresse
        </button>
      )}
    </form>
  );
}
