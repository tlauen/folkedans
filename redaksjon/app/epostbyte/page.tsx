import { cookies } from "next/headers";
import { authServer } from "@/lib/auth";
import { pendingEmailChange, emailChangeCookie } from "@/lib/profile";
import ConfirmationForm from "./confirmation-form";
export const dynamic = "force-dynamic";
export default async function EmailChange({
  searchParams,
}: {
  searchParams: Promise<{ sendt?: string }>;
}) {
  const token = (await cookies()).get(emailChangeCookie)?.value,
    pending = await pendingEmailChange(token);
  const { data } = await authServer().getSession();
  const email = data?.user?.email?.toLowerCase(),
    verified = Boolean(data?.user?.emailVerified);
  const allowed =
    pending &&
    verified &&
    (email === pending.old_email || email === pending.new_email);
  const q = await searchParams;
  return (
    <main className="public-main narrow">
      <h1>Stadfest ny e-postadresse</h1>
      {allowed ? (
        <ConfirmationForm
          email={pending.new_email}
          sent={q.sendt === "1"}
          verified={email === pending.new_email}
        />
      ) : (
        <>
          <p>
            Dette e-postbytet er ikkje gyldig lenger. Logg inn med den gamle
            adressa og start på nytt frå Min profil.
          </p>
          <a href="/logg-inn">Til innlogging</a>
        </>
      )}
    </main>
  );
}
