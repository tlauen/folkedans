import { configured } from "@/lib/db";
import LoginForm from "./login-form";
export const dynamic = "force-dynamic";
export default function Login() {
  return (
    <main className="public-main narrow">
      <p className="eyebrow">FOLKEDANS.NET · BALLADEARKIVET</p>
      <h1>Logg inn i redaksjonen</h1>
      <p>
        For inviterte redaktørar. Du får tilgang til redaksjonane du er invitert
        til. Du treng ikkje passord.
      </p>
      {configured() ? (
        <LoginForm />
      ) : (
        <div className="notice">
          <h2>Innlogginga er ikkje klar enno</h2>
          <p>
            Appen er under oppsett. Database og trygg innlogging må koplast til
            før redaksjonen kan ta henne i bruk.
          </p>
        </div>
      )}
      <p className="muted">
        Vil du berre melde frå om noko?{" "}
        <a href="/bidra">Send eit framlegg utan konto.</a>
      </p>
    </main>
  );
}
