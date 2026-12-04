"use client";
import { useState } from "react";
import { createAuthClient } from "@neon/auth/next";
const auth = createAuthClient();
export default function ConfirmationForm({
  email,
  sent: initialSent,
  verified: initialVerified,
}: {
  email: string;
  sent: boolean;
  verified: boolean;
}) {
  const [sent, setSent] = useState(initialSent),
    [verified, setVerified] = useState(initialVerified),
    [otp, setOtp] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function send() {
    setBusy(true);
    setError("");
    try {
      let r;
      try {
        r = await auth.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
      } catch {
        throw Error("Koden kunne ikkje sendast. Prøv igjen.");
      }
      if (r.error) throw Error("Koden kunne ikkje sendast. Prøv igjen.");
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prøv igjen.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!verified) {
        let r;
        try {
          r = await auth.signIn.emailOtp({ email, otp });
        } catch {
          throw Error(
            "Koden er ugyldig eller kunne ikkje stadfestast. Prøv igjen.",
          );
        }
        if (r.error) throw Error("Koden er ugyldig eller har gått ut.");
        setVerified(true);
      }
      const r = await fetch("/api/profile/email/complete", { method: "POST" });
      const data = await r.json();
      if (!r.ok) throw Error(data.error || "Bytet kunne ikkje fullførast.");
      window.location.assign("/profil?epost=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prøv igjen.");
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <p>
        Ny adresse: <strong>{email}</strong>
      </p>
      {verified ? (
        <p>
          Den nye adressa er stadfesta. Fullfør bytet for å bruke henne i
          redaksjonen.
        </p>
      ) : sent ? (
        <p>Skriv eingongskoden du fekk på denne adressa.</p>
      ) : (
        <p>Send ein kode til den nye adressa for å stadfeste bytet.</p>
      )}
      {(sent || verified) && (
        <form onSubmit={submit} className="stack">
          {!verified && (
            <label>
              Eingongskode
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                required
                minLength={6}
                maxLength={10}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </label>
          )}
          <button disabled={busy}>
            {busy
              ? "Vent litt …"
              : verified
                ? "Fullfør e-postbytet"
                : "Stadfest ny adresse"}
          </button>
        </form>
      )}
      {!verified && (
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={send}
        >
          {sent ? "Send ny kode" : "Send eingongskode"}
        </button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
